const readline = require('readline');
const { runBot, scheduleBot } = require('./tweetBot');
const logger = require('./logger');

// Create readline interface for user input
const readlineInterface = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

/**
 * Display interactive menu and handle user choices
 */
function showMenu(){
    console.log('\n===== AI Twitter Bot Menu =====');
    console.log('1. Post a tweet immediately');
    console.log('2. Schedule tweets');
    console.log('3. Exit');

    readlineInterface.question('Enter your choice (1-3): ', async (choice) => {
        switch (choice.trim()) {
            case '1':
                logger.info('Posting a tweet immediately...');
                const success = await runBot();
                if (success) {
                    logger.success('Tweet posted successfully!');
                } else {
                    logger.error('Failed to post tweet. Check the error logs above.');
                }
                setTimeout(() => {
                    if (!readlineInterface.closed) {
                        showMenu();
                    }
                }, 2000);
                break;

            case '2':
                showScheduleMenu();
                break;

            case '3':
                logger.info('Exiting the bot. Goodbye!');
                readlineInterface.close();
                process.exit(0);
                break;

            default:
                logger.warn('Invalid choice. Please try again.');
                showMenu();
                break;
        }
    });
}

/**
 * Display scheduling options menu and
 */
function showScheduleMenu() {
    console.log('\n===== Schedule Options =====');
    console.log('1. Every hour');
    console.log('2. Daily at 10:00 AM');
    console.log('3. Three times a day (9 AM, 2 PM, 7 PM)');
    console.log('4. Custom schedule (cron format)');
    console.log('5. Back to main menu');

    readlineInterface.question('Enter your choice (1-5): ', (choice) => {
        switch (choice.trim()) {
            case '1':
                scheduleBot('0 * * * *');
                break;

            case '2':
                scheduleBot('0 10 * * *');
                break;

            case '3':
                scheduleBot('0 9,14,19 * * *');
                break;

            case '4':
                readlineInterface.question('Enter cron schedule (e.g., "0 */4 * * *" for every 4 hours): ', (cronSchedule) => {
                    scheduleBot(cronSchedule);
                });
                break;

            case '5':
                showMenu();
                break;

            default:
                logger.warn('Invalid choice. Please try again.');
                showScheduleMenu();
                break;
        }
    });
}

// Start the interactive menu
logger.info('AI Twitter Bot CLI started.');
showMenu();
