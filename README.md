# 🤖 AI Twitter Bot (Text + Image)

A smart AI-powered bot that auto-posts tweets with meaningful text + beautiful images, powered by Node.js, Google Gemini AI, and Unsplash.

## 🔧 Features

- **AI Text Generation**: Uses Google Gemini API with fallback to pre-written tweets
- **Image Fetching**: Auto-fetches relevant Unsplash images based on tweet keywords
- **Twitter Integration**: Posts tweets with images using Twitter API v2
- **Interactive Menu**: Easy-to-use command-line interface
- **Scheduling**: Schedule tweets using cron expressions
- **Test Mode**: Preview tweets before posting (when API credentials not configured)
- **Error Handling**: Graceful fallbacks for API failures

## 📁 Project Structure

```
twitter/
├── tweetBot.js          # Main bot application with interactive menu
├── aiGenerator.js       # AI text generation (Gemini API)
├── imageFetcher.js      # Unsplash image fetching
├── config.js            # Centralized configuration
├── utils.js             # Helper utility functions
├── package.json         # Dependencies
├── .env                 # Environment variables (create this)
├── temp/                # Temporary image storage
└── preview/             # Test mode preview files
```

## 🌐 APIs Used

- **[Google Gemini API](https://ai.google.dev/)** - AI text generation (optional, has fallback)
- **[Unsplash API](https://unsplash.com/developers)** - Free image fetching (optional, has fallback)
- **[Twitter API v2](https://developer.twitter.com/)** - Posting tweets (required for actual posting)

## 📦 Installation

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn

### Setup Steps

1. **Clone or download the repository**

```bash
cd twitter
```

2. **Install dependencies**

```bash
npm install
```

3. **Create environment file**

Create a `.env` file in the project root:

```env
# Twitter API Credentials (Required for posting tweets)
TWITTER_API_KEY=your_twitter_api_key_here
TWITTER_API_SECRET=your_twitter_api_secret_here
TWITTER_ACCESS_TOKEN=your_twitter_access_token_here
TWITTER_ACCESS_SECRET=your_twitter_access_secret_here

# Gemini API Key (Optional - uses fallback if not set)
GEMINI_API_KEY=your_gemini_api_key_here

# Unsplash API Key (Optional - uses fallback images if not set)
UNSPLASH_ACCESS_KEY=your_unsplash_access_key_here
```

## 🔐 Getting API Keys

### Twitter API Credentials (Required)

1. Go to [Twitter Developer Portal](https://developer.twitter.com/)
2. Apply for a developer account (if needed)
3. Create a new Project and App
4. Enable **Read and Write** permissions
5. Generate:
   - API Key and Secret
   - Access Token and Secret
6. Add all 4 credentials to your `.env` file

### Gemini API Key (Optional)

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Sign in with your Google account
3. Click "Create API Key"
4. Copy the key to your `.env` file

**Note**: Without Gemini API key, the bot uses pre-written fallback tweets.

### Unsplash API Key (Optional)

1. Go to [Unsplash Developers](https://unsplash.com/developers)
2. Register as a developer
3. Create a new application
4. Copy your Access Key to your `.env` file

**Note**: Without Unsplash API key, the bot uses fallback image URLs.

## 💻 Usage

### Interactive Mode (Recommended)

Run the bot with an interactive menu:

```bash
npm start
```

Or:

```bash
node tweetBot.js
```

**Menu Options:**
1. **Post a tweet immediately** - Generate and post one tweet right away
2. **Schedule tweets** - Set up automated posting schedule
3. **Exit** - Close the bot

### Schedule Options

When you choose option 2, you can select:

1. **Every hour** - Posts once every hour
2. **Daily at 10:00 AM** - Posts once per day at 10 AM
3. **Three times a day** - Posts at 9 AM, 2 PM, and 7 PM
4. **Custom schedule** - Enter your own cron expression
5. **Back to main menu** - Return to main menu

### Running Programmatically

You can also use the bot programmatically:

```javascript
const { generateAndPostTweet } = require('./tweetBot');

// Post a motivational tweet
await generateAndPostTweet('', 'motivational');

// Post a tech tweet about AI
await generateAndPostTweet('artificial intelligence', 'tech');

// Post a coding tweet
await generateAndPostTweet('JavaScript tips', 'coding');
```

## 🎨 Customization

### Tweet Styles

The bot supports three styles (defined in `config.js`):

- `motivational` - Inspiring quotes about success and growth
- `tech` - Technology and innovation topics
- `coding` - Programming and development tips

### Adding New Styles

Edit `aiGenerator.js` and add to the `getPromptForStyle()` function:

```javascript
function getPromptForStyle(style, topic = '') {
  const defaultTopics = {
    // ... existing styles ...
    business: 'business strategy, entrepreneurship, or startups'
  };
  // ...
}
```

Then update `config.js`:

```javascript
tweet: {
  availableStyles: ['motivational', 'tech', 'coding', 'business']
}
```

### Configuration Options

All settings are centralized in `config.js`:

- Tweet max length
- Default style
- File paths
- API timeouts
- Gemini model preferences

## 🔍 Test Mode

If Twitter API credentials are not configured, the bot runs in **Test Mode**:

- Generates tweets and fetches images normally
- Creates a preview HTML file instead of posting
- Preview saved to `preview/preview.html`
- Open the HTML file in your browser to see how the tweet would look

This is useful for testing before configuring Twitter API credentials.

## 🛠️ Troubleshooting

### Bot says "TEST MODE" and doesn't post

**Solution**: Check your `.env` file has all 4 Twitter credentials:
- `TWITTER_API_KEY`
- `TWITTER_API_SECRET`
- `TWITTER_ACCESS_TOKEN`
- `TWITTER_ACCESS_SECRET`

### Gemini API errors (but still works)

**Solution**: This is normal if you don't have a Gemini API key. The bot automatically uses fallback tweets.

### Unsplash API 404 errors

**Solution**: Either:
- Get an Unsplash API key and add it to `.env`
- Or ignore it - the bot uses fallback images automatically

### Image download fails

**Solution**: Check your internet connection. The bot will try fallback images if download fails.

## 🚀 Deployment

### Local Development

Run directly on your machine:

```bash
npm start
```

### Using PM2 (Recommended for VPS)

```bash
# Install PM2
npm install -g pm2

# Start bot
pm2 start tweetBot.js --name twitter-bot

# Keep it running after restart
pm2 startup
pm2 save

# View logs
pm2 logs twitter-bot
```

### Cloud Deployment Options

- **Render**: Create a web service, set startup command: `node tweetBot.js`
- **Railway**: Deploy with GitHub integration
- **Heroku**: Use a worker dyno with `node tweetBot.js` as the command
- **AWS/GCP/Azure**: Use a compute instance or serverless function

**Important**: For scheduled tweets, keep the process running 24/7 or use a cron service.

## 📝 Code Structure

### Main Files

- **`tweetBot.js`** - Main application, interactive menu, tweet posting
- **`aiGenerator.js`** - AI text generation logic, Gemini API integration
- **`imageFetcher.js`** - Image fetching from Unsplash, download handling
- **`config.js`** - All configuration constants
- **`utils.js`** - Reusable helper functions

### How It Works

1. **Text Generation**: Bot generates tweet text using Gemini AI (or fallback)
2. **Image Search**: Keywords extracted, used to find relevant Unsplash image
3. **Image Download**: Image downloaded to temporary directory
4. **Post Tweet**: Tweet posted to Twitter with image attachment
5. **Cleanup**: Temporary files deleted

## 🤝 Contributing

Feel free to:
- Add new tweet styles
- Improve error handling
- Add more fallback tweets/images
- Enhance the interactive menu
- Optimize code performance

## 📄 License

MIT License - Feel free to use and modify as needed.

## 🙏 Credits

- **Images**: [Unsplash](https://unsplash.com/) - Free high-quality photos
- **AI**: [Google Gemini](https://ai.google.dev/) - AI text generation
- **Twitter**: [Twitter API v2](https://developer.twitter.com/) - Social media platform

## 📞 Support

If you encounter issues:

1. Check the `.env` file has correct credentials
2. Verify all dependencies are installed: `npm install`
3. Check console logs for specific error messages
4. Ensure you have an active internet connection

---

**Enjoy automating your Twitter posts! 🐦✨**
