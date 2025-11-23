require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');
const CONFIG = require('./config');
const { isValidApiKey, isExpectedFallbackError } = require('./utils');
const logger = require('./logger');

// Initialize Gemini client
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Fallback tweets when API is unavailable
const fallbackTweets = [
  {
    text: "Embracing the journey of growth and learning every day. 🌱 #Motivation",
    keywords: ["motivation", "growth", "journey"]
  },
  {
    text: "The best code is the one that's easy to delete. Keep it simple! 💻 #CodingTips",
    keywords: ["coding", "programming", "developer"]
  },
  {
    text: "Innovation happens at the intersection of different disciplines. Stay curious! 🚀 #Innovation",
    keywords: ["innovation", "technology", "future"]
  },
  {
    text: "Small consistent steps lead to remarkable progress over time. 🏃‍♂️ #Progress",
    keywords: ["progress", "consistency", "improvement"]
  },
  {
    text: "Learning from failures is the secret ingredient to success. 🔑 #GrowthMindset",
    keywords: ["success", "failure", "learning"]
  }
];

/**
 * Get prompt template based on style
 * @param {string} style - Tweet style (motivational, tech, coding)
 * @param {string} topic - Optional topic
 * @returns {string} - Formatted prompt
 */
function getPromptForStyle(style, topic = '') {
  const defaultTopics = {
    motivational: 'success, growth, or personal development',
    tech: 'technology, AI, or innovation',
    coding: 'programming, coding tips, or development'
  };

  const topicText = topic || defaultTopics[style] || defaultTopics.motivational;

  return `
    Create a short, inspiring tweet about ${topicText} (max ${CONFIG.tweet.maxLength} characters). 
    Include 1-2 relevant hashtags and an emoji. 
    Also, provide 3 keywords for image search.
    
    Return the response ONLY as a valid JSON object with the following structure:
    {
      "text": "The tweet text here",
      "keywords": ["keyword1", "keyword2", "keyword3"]
    }
    Do not include markdown formatting or code blocks in the response.
  `;
}

/**
 * Get Gemini model with fallback options
 * @returns {object} - Gemini model instance
 */
function getGeminiModel() {
  const { geminiModels, api } = CONFIG;

  // Try each model in order
  for (const modelName of geminiModels) {
    try {
      return genAI.getGenerativeModel({
        model: modelName,
        generationConfig: {
          temperature: api.geminiTemperature,
          topP: api.geminiTopP,
          topK: api.geminiTopK,
          maxOutputTokens: api.geminiMaxTokens,
          responseMimeType: "application/json",
        }
      });
    } catch (error) {
      // Try next model if this one fails
      continue;
    }
  }

  // If all models fail, throw error
  throw new Error('No valid Gemini model available');
}

/**
 * Generates tweet text using Gemini API with fallback options
 * @param {string} topic - Optional topic for the tweet
 * @param {string} style - Style of the tweet (motivational, tech, coding)
 * @returns {Promise<{text: string, keywords: string[]}>} - Generated tweet text and keywords
 */
async function generateTweetText(topic = '', style = CONFIG.tweet.defaultStyle) {
  const prompt = getPromptForStyle(style, topic);

  try {
    logger.info('Attempting to generate text with Gemini API...');
    return await generateTextWithGemini(prompt);
  } catch (error) {
    // Only log unexpected errors
    if (isValidApiKey(process.env.GEMINI_API_KEY, 'your_gemini_api_key') &&
      !isExpectedFallbackError(error)) {
      logger.error('Gemini API error:', error.message);
    }

    logger.warn('Using fallback tweet data...');
    return getRandomFallbackTweet();
  }
}

/**
 * Generate tweet text using Gemini API
 * @param {string} prompt - The prompt to send to Gemini
 * @returns {Promise<{text: string, keywords: string[]}>} - Generated text and keywords
 */
async function generateTextWithGemini(prompt) {
  // Check if API key is valid
  if (!isValidApiKey(process.env.GEMINI_API_KEY, 'your_gemini_api_key')) {
    throw new Error('Valid Gemini API key not found');
  }

  try {
    const model = getGeminiModel();

    logger.debug('Sending prompt to Gemini API:', prompt);

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const responseText = response.text().trim();

    logger.debug('Received response from Gemini API:', responseText);

    return parseAiResponse(responseText);
  } catch (error) {
    // Only log unexpected errors
    if (isValidApiKey(process.env.GEMINI_API_KEY, 'your_gemini_api_key') &&
      !isExpectedFallbackError(error)) {
      logger.error('Error in Gemini generation:', error.message);
    }
    throw error; // Rethrow to trigger fallback
  }
}

/**
 * Parse AI response to extract tweet text and keywords
 * @param {string} responseText - The raw response from the AI
 * @returns {{text: string, keywords: string[]}} - Processed text and keywords
 */
function parseAiResponse(responseText) {
  try {
    // Clean up markdown code blocks if present (just in case)
    const cleanJson = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
    const data = JSON.parse(cleanJson);

    let tweetText = data.text;
    let keywords = data.keywords || [];

    // Ensure tweet is within character limit
    if (tweetText.length > CONFIG.tweet.maxLength) {
      tweetText = tweetText.substring(0, CONFIG.tweet.maxLength - 3) + '...';
    }

    return {
      text: tweetText,
      keywords: keywords.slice(0, 3) // Limit to 3 keywords
    };
  } catch (error) {
    logger.error('Failed to parse AI response as JSON:', error.message);
    throw new Error('Invalid JSON response from AI');
  }
}

/**
 * Get a random fallback tweet
 * @returns {{text: string, keywords: string[]}} - Random fallback tweet
 */
function getRandomFallbackTweet() {
  return fallbackTweets[Math.floor(Math.random() * fallbackTweets.length)];
}

module.exports = { generateTweetText };
