const path = require('path');

/**
 * Configuration constants for the Twitter Bot
 */
const CONFIG = {
  // Tweet settings
  tweet: {
    maxLength: 200,
    defaultStyle: 'motivational',
    availableStyles: ['motivational', 'tech', 'coding']
  },
  
  // File paths
  paths: {
    temp: path.join(__dirname, 'temp'),
    preview: path.join(__dirname, 'preview')
  },
  
  // API settings
  api: {
    imageDownloadTimeout: 30000,  // 30 seconds
    unsplashApiTimeout: 10000,     // 10 seconds
    geminiMaxTokens: 200,
    geminiTemperature: 0.7,
    geminiTopP: 0.8,
    geminiTopK: 40
  },
  
  // Model names (try in order)
  geminiModels: ['gemini-2.0-flash', 'gemini-2.0-flash-lite'],
  
  // Test mode identifier
  testModeId: 'test-tweet-id'
};

module.exports = CONFIG;

