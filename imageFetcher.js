require('dotenv').config();
const axios = require('axios');
const fs = require('fs');
const path = require('path');
const CONFIG = require('./config');
const { isValidApiKey, getFallbackImageUrl, ensureDirectoryExists, cleanDirectory } = require('./utils');
const logger = require('./logger');

// Fallback image URLs when API is unavailable
const fallbackImageUrls = {
  'motivation': 'https://images.unsplash.com/photo-1531747118685-ca8fa6e08806',
  'growth': 'https://images.unsplash.com/photo-1552581234-26160f608093',
  'journey': 'https://images.unsplash.com/photo-1500835556837-99ac94a94552',
  'coding': 'https://images.unsplash.com/photo-1555066931-4365d14bab8c',
  'programming': 'https://images.unsplash.com/photo-1587620962725-abab7fe55159',
  'developer': 'https://images.unsplash.com/photo-1498050108023-c5249f4df085',
  'innovation': 'https://images.unsplash.com/photo-1451187580459-43490279c0fa',
  'technology': 'https://images.unsplash.com/photo-1518770660439-4636190af475',
  'future': 'https://images.unsplash.com/photo-1451187580459-43490279c0fa',
  'success': 'https://images.unsplash.com/photo-1533228876829-65c94e7b5025',
  'failure': 'https://images.unsplash.com/photo-1593113598332-cd59a93c6138',
  'learning': 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b',
  'default': 'https://images.unsplash.com/photo-1507608616759-54f48f0af0ee'
};

/**
 * Fetch image from Unsplash API
 * @param {string[]} keywords - Keywords for image search
 * @returns {Promise<{imageUrl: string, photographer: string, unsplashLink: string}>}
 */
async function fetchImageFromUnsplashApi(keywords) {
  const query = keywords.join(',');

  const response = await axios.get('https://api.unsplash.com/photos/random', {
    params: {
      query,
      orientation: 'landscape',
    },
    headers: {
      Authorization: `Client-ID ${process.env.UNSPLASH_ACCESS_KEY}`
    },
    timeout: CONFIG.api.unsplashApiTimeout
  });

  return {
    imageUrl: response.data.urls.regular,
    photographer: response.data.user.name,
    unsplashLink: response.data.links.html
  };
}

/**
 * Get image URL (from API or fallback)
 * @param {string[]} keywords - Keywords for image search
 * @returns {Promise<{imageUrl: string, photographer: string, unsplashLink: string}>}
 */
async function getImageUrl(keywords) {
  // Try Unsplash API if key is available
  if (isValidApiKey(process.env.UNSPLASH_ACCESS_KEY, 'your_unsplash_access_key')) {
    try {
      return await fetchImageFromUnsplashApi(keywords);
    } catch (error) {
      logger.warn('Unsplash API error, using fallback image...');
    }
  } else {
    logger.warn('No Unsplash API key found, using fallback image...');
  }

  // Use fallback image
  const imageUrl = getFallbackImageUrl(keywords, fallbackImageUrls);
  return {
    imageUrl,
    photographer: 'Unsplash Photographer',
    unsplashLink: 'https://unsplash.com'
  };
}

/**
 * Download image from URL to disk
 * @param {string} imageUrl - URL of the image to download
 * @param {string} imagePath - Local path to save the image
 * @returns {Promise<void>}
 */
function downloadImage(imageUrl, imagePath) {
  return new Promise((resolve, reject) => {
    axios({
      url: imageUrl,
      method: 'GET',
      responseType: 'stream',
      timeout: CONFIG.api.imageDownloadTimeout
    })
      .then(imageResponse => {
        const writer = fs.createWriteStream(imagePath);
        imageResponse.data.pipe(writer);

        writer.on('finish', () => {
          // Verify file was created and has content
          if (fs.existsSync(imagePath)) {
            const stats = fs.statSync(imagePath);
            if (stats.size > 0) {
              logger.info('Image downloaded successfully. Size:', stats.size, 'bytes');
              resolve();
            } else {
              reject(new Error('Downloaded image file is empty'));
            }
          } else {
            reject(new Error('Image file was not created'));
          }
        });

        writer.on('error', reject);
        imageResponse.data.on('error', reject);
      })
      .catch(reject);
  });
}

/**
 * Fetches an image from Unsplash based on keywords
 * @param {string[]} keywords - Keywords for image search
 * @returns {Promise<{imagePath: string, photographer: string, unsplashLink: string}>} - Image details
 */
async function fetchImageFromUnsplash(keywords) {
  try {
    // Setup temp directory
    const tempDir = CONFIG.paths.temp;
    ensureDirectoryExists(tempDir);
    cleanDirectory(tempDir);

    // Get image URL (API or fallback)
    const { imageUrl, photographer, unsplashLink } = await getImageUrl(keywords);

    // Download the image
    logger.info('Downloading image from:', imageUrl);
    const timestamp = Date.now();
    const imagePath = path.join(tempDir, `unsplash_${timestamp}.jpg`);

    await downloadImage(imageUrl, imagePath);

    return {
      imagePath,
      photographer,
      unsplashLink
    };
  } catch (error) {
    // Final fallback: try downloading default fallback image
    logger.error('Error fetching image, using default fallback...');

    const tempDir = CONFIG.paths.temp;
    ensureDirectoryExists(tempDir);

    const fallbackUrl = getFallbackImageUrl(keywords, fallbackImageUrls);
    const timestamp = Date.now();
    const imagePath = path.join(tempDir, `unsplash_${timestamp}.jpg`);

    try {
      await downloadImage(fallbackUrl, imagePath);
      return {
        imagePath,
        photographer: 'Unsplash Photographer',
        unsplashLink: 'https://unsplash.com'
      };
    } catch (fallbackError) {
      logger.error('Error fetching fallback image:', fallbackError.message);
      throw new Error('Failed to fetch image: ' + error.message);
    }
  }
}

module.exports = { fetchImageFromUnsplash };
