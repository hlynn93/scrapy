const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

/**
 * Opens a web page using Puppeteer
 * @param {string} url - The URL to open
 * @param {Object} options - Optional configuration
 */
async function openWebPage(url, options = {}) {
    // Extract meaningful filename from URL
    const urlObj = new URL(url);
    
    // Clean the pathname by removing trailing slash and hash
    let pathname = urlObj.pathname;
    // Remove trailing slash, slash+hash, or just hash from pathname
    pathname = pathname.replace(/\/(#.*)?$|(#.*)$/g, '');
    
    const pathParts = pathname.split('/').filter(part => part.length > 0);
    let slug = pathParts.length > 0 ? pathParts[pathParts.length - 1] : 'page';
    
    // Handle empty hash or fragment identifiers
    if (urlObj.hash === '#' || urlObj.hash === '') {
        // Already handled by taking pathname
    }
    
    const baseFilename = slug || 'page';

    // Create output directory if it doesn't exist
    const outputDir = 'output';
    if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
    }

    const {
        headless = true,
        viewport = { width: 1280, height: 720 },
        waitTime = 2000,
        screenshot = false,
        screenshotPath = path.join(outputDir, `${baseFilename}-screenshot.png`),
        pdf = false,
        pdfPath = path.join(outputDir, `${baseFilename}.pdf`)
    } = options;

    let browser;
    try {
        console.log(`Opening browser${headless ? ' (headless mode)' : ''}...`);
        
        // Launch the browser
        browser = await puppeteer.launch({
            headless: headless,
            defaultViewport: viewport,
            args: ['--no-sandbox', '--disable-setuid-sandbox']
        });

        console.log(`Navigating to: ${url}`);
        
        // Create a new page
        const page = await browser.newPage();
        
        // Navigate to the URL
        await page.goto(url, { 
            waitUntil: 'networkidle2',
            timeout: 30000 
        });

        console.log(`Successfully loaded: ${url}`);
        console.log(`Page title: ${await page.title()}`);

        // Wait for specified time to let the page fully load
        if (waitTime > 0) {
            console.log(`Waiting ${waitTime}ms for page to fully load...`);
            await new Promise(resolve => setTimeout(resolve, waitTime));
        }

        // Take screenshot if requested
        if (screenshot) {
            console.log(`Taking screenshot: ${screenshotPath}`);
            await page.screenshot({ path: screenshotPath, fullPage: true });
        }

        // Generate PDF if requested
        if (pdf) {
            console.log(`Generating PDF: ${pdfPath}`);
            await page.pdf({ 
                path: pdfPath, 
                format: 'A4',
                printBackground: true,
                margin: {
                    top: '20px',
                    bottom: '20px',
                    left: '20px',
                    right: '20px'
                }
            });
        }

        // You can add more scraping logic here
        // For example:
        // const pageContent = await page.content();
        // const links = await page.$$eval('a', anchors => anchors.map(a => a.href));
        
        return {
            success: true,
            title: await page.title(),
            url: page.url(),
            page: page // Return page object for further operations
        };

    } catch (error) {
        console.error('Error opening web page:', error.message);
        return {
            success: false,
            error: error.message
        };
    } finally {
        if (browser) {
            await browser.close();
            console.log('Browser closed.');
        }
    }
}

// Main function to run the script
async function main() {
    const args = process.argv.slice(2);
    
    if (args.length === 0) {
        console.log('Usage: node web-scraper.js <URL> [options]');
        console.log('Options:');
        console.log('  --headless=false    Run browser in visible mode');
        console.log('  --screenshot        Take a screenshot');
        console.log('  --pdf               Generate a PDF');
        console.log('  --wait=<ms>         Wait time in milliseconds (default: 2000)');
        console.log('');
        console.log('Examples:');
        console.log('  node web-scraper.js https://example.com');
        console.log('  node web-scraper.js https://google.com --headless=false --screenshot');
        console.log('  node web-scraper.js https://github.com --wait=5000');
        console.log('  node web-scraper.js https://example.com --pdf --screenshot');
        process.exit(1);
    }

    const url = args[0];
    const options = {};

    // Parse command line options
    args.slice(1).forEach(arg => {
        if (arg.startsWith('--headless=')) {
            options.headless = arg.split('=')[1] !== 'false';
        } else if (arg === '--screenshot') {
            options.screenshot = true;
        } else if (arg === '--pdf') {
            options.pdf = true;
        } else if (arg.startsWith('--wait=')) {
            options.waitTime = parseInt(arg.split('=')[1]) || 2000;
        }
    });

    // Validate URL
    try {
        new URL(url);
    } catch (error) {
        console.error('Invalid URL provided:', url);
        process.exit(1);
    }

    console.log('Starting web scraper...');
    const result = await openWebPage(url, options);
    
    if (result.success) {
        console.log('✅ Web page opened successfully!');
    } else {
        console.log('❌ Failed to open web page');
        process.exit(1);
    }
}

// Export the function for use in other modules
module.exports = { openWebPage };

// Run the script if called directly
if (require.main === module) {
    main().catch(console.error);
}
