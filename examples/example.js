const { openWebPage } = require('../scripts/web-scraper');

/**
 * Example script showing how to use the web scraper
 */
async function example() {
    console.log('=== Example: Opening Google.com ===');
    
    // Example 1: Basic usage
    const result1 = await openWebPage('https://google.com', {
        headless: true,
        waitTime: 3000
    });
    
    if (result1.success) {
        console.log(`✅ Successfully opened: ${result1.title}`);
    }

    console.log('\n=== Example: Taking a screenshot ===');
    
    // Example 2: Taking a screenshot
    const result2 = await openWebPage('https://example.com', {
        headless: true,
        screenshot: true,
        screenshotPath: 'output/example-screenshot.png',
        waitTime: 2000
    });
    
    if (result2.success) {
        console.log(`✅ Screenshot saved: output/example-screenshot.png`);
    }

    console.log('\nExamples completed!');
}

// Run the example
example().catch(console.error);
