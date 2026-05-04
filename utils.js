const fs = require('fs');
const path = require('path');
const CONFIG = require('./config');

/**
 * Helper utility functions
 */

/**
 * Check if an API key is valid (not empty and not a placeholder)
 * @param {string} key - The API key to check
 * @param {string} placeholder - The placeholder text to check against
 * @returns {boolean} - True if key is valid
 */
function isValidApiKey(key, placeholder = 'your_') {
  return key && !key.includes(placeholder) && key.length > 10;
}

/**
 * Ensure a directory exists, create if it doesn't
 * @param {string} dirPath - Path to the directory
 */
function ensureDirectoryExists(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

/**
 * Find a matching fallback image URL based on keywords
 * @param {string[]} keywords - Keywords to match
 * @param {object} fallbackUrls - Object mapping keywords to URLs
 * @returns {string} - The matched URL or default
 */
function getFallbackImageUrl(keywords, fallbackUrls) {
  if (!keywords || keywords.length === 0) {
    return fallbackUrls['default'];
  }
  
  const matchedKeyword = keywords.find(keyword => 
    fallbackUrls[keyword.toLowerCase()]
  ) || 'default';
  
  return fallbackUrls[matchedKeyword] || fallbackUrls['default'];
}

/**
 * Clean up old files in a directory
 * @param {string} dirPath - Directory path to clean
 */
function cleanDirectory(dirPath) {
  if (!fs.existsSync(dirPath)) {
    return;
  }
  
  const files = fs.readdirSync(dirPath);
  for (const file of files) {
    try {
      fs.unlinkSync(path.join(dirPath, file));
    } catch (error) {
      // Ignore errors when deleting old files
    }
  }
}

/**
 * Check if error is an expected fallback scenario (404, not found)
 * @param {Error} error - The error object
 * @returns {boolean} - True if it's an expected fallback error
 */
function isExpectedFallbackError(error) {
  const message = error.message || '';
  return message.includes('404') || 
         message.includes('not found') || 
         message.includes('Not Found') ||
         message.includes('429') ||
         message.includes('quota') ||
         message.includes('rate limit');
}

module.exports = {
  isValidApiKey,
  ensureDirectoryExists,
  getFallbackImageUrl,
  cleanDirectory,
  isExpectedFallbackError
};

