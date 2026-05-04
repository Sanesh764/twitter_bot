require('dotenv').config();
const { TwitterApi } = require('twitter-api-v2');
const cron = require('node-cron');
const fs = require('fs');
const path = require('path');
const { generateTweetText } = require('./aiGenerator');
const { fetchImageFromUnsplash } = require('./imageFetcher');
const CONFIG = require('./config');
const { ensureDirectoryExists } = require('./utils');
const logger = require('./logger');

// Check if Twitter API credentials are available
const hasTwitterCredentials = (
  process.env.TWITTER_API_KEY &&
  process.env.TWITTER_API_SECRET &&
  process.env.TWITTER_ACCESS_TOKEN &&
  process.env.TWITTER_ACCESS_SECRET
);

// Initialize Twitter client if credentials are available
let twitterClient = null;
if (hasTwitterCredentials) {
  const client = new TwitterApi({
    appKey: process.env.TWITTER_API_KEY,
    appSecret: process.env.TWITTER_API_SECRET,
    accessToken: process.env.TWITTER_ACCESS_TOKEN,
    accessSecret: process.env.TWITTER_ACCESS_SECRET,
  });
  twitterClient = client.readWrite;
}

/**
 * Create a preview HTML file for test mode
 * @param {string} tweetText - The tweet text
 * @param {string} imagePath - Path to the image
 * @param {string} photographer - Photographer name
 * @returns {string} - Path to the preview HTML file
 */
function createTweetPreview(tweetText, imagePath, photographer) {
  const previewDir = CONFIG.paths.preview;
  ensureDirectoryExists(previewDir);

  // Copy image to preview directory
  const previewImagePath = path.join(previewDir, path.basename(imagePath));
  fs.copyFileSync(imagePath, previewImagePath);

  // Create HTML preview
  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Tweet Preview</title>
      <style>
        body { font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; }
        .tweet { border: 1px solid #ccc; border-radius: 10px; padding: 15px; margin-bottom: 20px; }
        img { max-width: 100%; border-radius: 10px; }
        .attribution { font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <h1>Tweet Preview</h1>
      <div class="tweet">
        <p>${tweetText}</p>
        <img src="${path.basename(imagePath)}" alt="Tweet image">
        <p class="attribution">Image by ${photographer} on Unsplash</p>
      </div>
    </body>
    </html>
  `;

  const previewHtmlPath = path.join(previewDir, 'preview.html');
  fs.writeFileSync(previewHtmlPath, htmlContent);

  return previewHtmlPath;
}

/**
 * Post tweet in test mode (create preview instead)
 * @param {string} tweetText - The tweet text
 * @param {string} imagePath - Path to the image
 * @param {string} photographer - Photographer name
 * @param {string} unsplashLink - Unsplash link
 * @returns {object} - Test mode response
 */
function postTweetTestMode(tweetText, imagePath, photographer, unsplashLink) {
  logger.warn('TEST MODE: Twitter API credentials not found. Tweet would be posted with:');
  logger.info(`Text: ${tweetText}`);
  logger.info(`Image by ${photographer} on Unsplash`);
  logger.info(`Image Path: ${imagePath}`);

  const previewPath = createTweetPreview(tweetText, imagePath, photographer);
  logger.success(`Preview saved to ${previewPath}`);

  return {
    id: CONFIG.testModeId,
    preview: previewPath
  };
}

/**
 * Post tweet to Twitter API
 * @param {string} tweetText - The tweet text
 * @param {string} imagePath - Path to the image
 * @param {string} photographer - Photographer name
 * @returns {Promise<object>} - Tweet response data
 */
async function postTweetToTwitter(tweetText, imagePath, photographer) {
  // Verify image exists
  if (!fs.existsSync(imagePath)) {
    throw new Error(`Image file not found: ${imagePath}`);
  }

  // Upload image to Twitter
  logger.info('Uploading image to Twitter...');
  const mediaId = await twitterClient.v1.uploadMedia(imagePath, {
    mimeType: 'image/jpeg'
  });
  logger.info('Image uploaded. Media ID:', mediaId);

  // Post tweet with image
  logger.info('Posting tweet with image...');
  const tweet = await twitterClient.v2.tweet({
    text: `${tweetText}\n\nImage by ${photographer} on Unsplash`,
    media: {
      media_ids: [String(mediaId)]
    }
  });

  if (tweet.data && tweet.data.id) {
    logger.success('Tweet posted successfully! Tweet ID:', tweet.data.id);
    logger.info('View your tweet at: https://twitter.com/user/status/' + tweet.data.id);
    return tweet.data;
  } else {
    throw new Error('Tweet posted but no ID returned. Response: ' + JSON.stringify(tweet));
  }
}

/**
 * Posts a tweet with text and image
 * @param {string} tweetText - The text content of the tweet
 * @param {string} imagePath - Path to the image file
 * @param {string} photographer - Name of the photographer for attribution
 * @param {string} unsplashLink - Link to the image on Unsplash
 * @returns {Promise<object>} - Tweet response data
 */
async function postTweet(tweetText, imagePath, photographer, unsplashLink) {
  try {
    logger.info(`Posting tweet: ${tweetText}`);
    logger.info(`Image by ${photographer} on Unsplash`);

    // Use test mode if Twitter client not available
    if (!twitterClient) {
      return postTweetTestMode(tweetText, imagePath, photographer, unsplashLink);
    }

    // Post to Twitter
    return await postTweetToTwitter(tweetText, imagePath, photographer);
  } catch (error) {
    logger.error('Error posting tweet:');
    logger.error('Error message:', error.message);
    if (error.code) logger.error('Error code:', error.code);
    if (error.data) {
      try {
        logger.error('Error data:', JSON.stringify(error.data, null, 2));
      } catch (_) {
        logger.error('Error data:', String(error.data));
      }
    }
    if (error.response && error.response.status) {
      logger.error('Response status:', error.response.status);
    }
    throw error;
  }
}

/**
 * Clean up temporary image file
 * @param {string} imagePath - Path to the image file
 */
function cleanupImageFile(imagePath) {
  if (imagePath && fs.existsSync(imagePath) && hasTwitterCredentials) {
    try {
      fs.unlinkSync(imagePath);
      logger.success('Temporary image file deleted');
    } catch (error) {
      logger.warn('Warning: Could not delete temporary image file:', error.message);
    }
  }
}

/**
 * Generates and posts a tweet with AI-generated text and Unsplash image
 * @param {string} topic - Optional topic for the tweet
 * @param {string} style - Style of the tweet (motivational, tech, coding)
 * @returns {Promise<object>} - Tweet response data
 */
async function generateAndPostTweet(topic = '', style = CONFIG.tweet.defaultStyle) {
  let imagePath = null;

  try {
    // Step 1: Generate tweet text
    logger.info('Step 1: Generating tweet text...');
    const { text, keywords } = await generateTweetText(topic, style);
    logger.success('Generated text:', text);
    logger.info('Keywords for image search:', keywords);

    // Step 2: Fetch image
    logger.info('Step 2: Fetching image from Unsplash...');
    const imageData = await fetchImageFromUnsplash(keywords);
    imagePath = imageData.imagePath;
    const { photographer, unsplashLink } = imageData;
    logger.success('Image fetched successfully:', imagePath);

    // Step 3: Post tweet
    logger.info('Step 3: Posting tweet to Twitter...');
    const tweetData = await postTweet(text, imagePath, photographer, unsplashLink);
    logger.success('Tweet posted successfully!');

    // Step 4: Cleanup
    cleanupImageFile(imagePath);

    return tweetData;
  } catch (error) {
    logger.error('\n❌ Error in generate and post tweet process:');
    logger.error('Error type:', error.constructor ? error.constructor.name : 'Unknown');
    logger.error('Error message:', error.message);

    // Cleanup on error
    if (imagePath && fs.existsSync(imagePath) && hasTwitterCredentials) {
      try {
        fs.unlinkSync(imagePath);
        logger.info('Cleaned up temporary image file after error');
      } catch (cleanupError) {
        // Ignore cleanup errors
      }
    }

    throw error;
  }
}

/**
 * Run the bot once
 * @returns {Promise<boolean>} - True if successful
 */
async function runBot() {
  try {
    await generateAndPostTweet('', CONFIG.tweet.defaultStyle);
    return true;
  } catch (error) {
    logger.error('Bot execution failed:', error.message);
    return false;
  }
}

/**
 * Schedule tweets at a specific time
 * @param {string} cronSchedule - Cron schedule expression
 */
function scheduleBot(cronSchedule) {
  logger.info(`Bot scheduled to run at: ${cronSchedule}`);
  cron.schedule(cronSchedule, async () => {
    logger.info('Running scheduled tweet at', new Date().toISOString());
    await runBot();
  });
  logger.info('Bot is now running in scheduled mode. Keep this process running.');
  logger.info('Press Ctrl+C to exit.');
}

// Export functions for external use
module.exports = { generateAndPostTweet, runBot, scheduleBot };

// If run directly, execute once
if (require.main === module) {
  runBot().then(() => {
    // Optional: process.exit(0) if you want it to close immediately after
  }).catch((error) => {
    logger.error('Bot execution failed:', error);
    process.exit(1);
  });
}
