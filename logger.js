/**
 * Simple logger utility for standardized console output
 */

const getTimestamp = () => new Date().toISOString();

const logger = {
  info: (message, ...args) => {
    console.log(`[${getTimestamp()}] [INFO] ${message}`, ...args);
  },
  
  warn: (message, ...args) => {
    console.warn(`[${getTimestamp()}] [WARN] ${message}`, ...args);
  },
  
  error: (message, ...args) => {
    console.error(`[${getTimestamp()}] [ERROR] ${message}`, ...args);
  },
  
  success: (message, ...args) => {
    console.log(`[${getTimestamp()}] [SUCCESS] ${message}`, ...args);
  },
  
  debug: (message, ...args) => {
    if (process.env.DEBUG) {
      console.log(`[${getTimestamp()}] [DEBUG] ${message}`, ...args);
    }
  }
};

module.exports = logger;
