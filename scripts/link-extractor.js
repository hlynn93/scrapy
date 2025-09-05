const puppeteer = require('puppeteer');

/**
 * Extracts all links from a specific DOM element on a web page
 * @param {string} url - The URL to scrape
 * @param {string} selector - CSS selector for the DOM element to search within
 * @param {Object} options - Optional configuration
 */
async function extractLinks(url, selector, options = {}) {
    const {
        headless = true,
        viewport = { width: 1280, height: 720 },
        waitTime = 2000,
        timeout = 30000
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
            timeout: timeout 
        });

        console.log(`Successfully loaded: ${url}`);
        console.log(`Page title: ${await page.title()}`);

        // Wait for specified time to let the page fully load
        if (waitTime > 0) {
            console.log(`Waiting ${waitTime}ms for page to fully load...`);
            await new Promise(resolve => setTimeout(resolve, waitTime));
        }

        // Check if the selector exists
        const elementExists = await page.$(selector);
        if (!elementExists) {
            throw new Error(`Element with selector "${selector}" not found on the page`);
        }

        console.log(`Found element with selector: ${selector}`);
        console.log('Extracting links...');

        // Extract all links within the specified element and convert relative URLs to absolute
        const links = await page.evaluate((sel, baseUrl) => {
            const element = document.querySelector(sel);
            if (!element) {
                return [];
            }

            const anchors = element.querySelectorAll('a[href]');
            const linkData = [];

            anchors.forEach(anchor => {
                const href = anchor.getAttribute('href');
                const text = anchor.textContent.trim();
                
                // Convert relative URLs to absolute URLs
                let absoluteUrl;
                try {
                    const fullUrl = new URL(href, baseUrl);
                    
                    // Clean up the absolute URL by removing trailing slash and empty hashes
                    let cleanUrl = fullUrl.origin + fullUrl.pathname;
                    
                    // Remove trailing slash unless it's the root path
                    if (cleanUrl.endsWith('/') && cleanUrl !== fullUrl.origin + '/') {
                        cleanUrl = cleanUrl.slice(0, -1);
                    }
                    
                    // Add search params if they exist
                    if (fullUrl.search) {
                        cleanUrl += fullUrl.search;
                    }
                    
                    // Add hash only if it's not empty
                    if (fullUrl.hash && fullUrl.hash !== '#') {
                        cleanUrl += fullUrl.hash;
                    }
                    
                    absoluteUrl = cleanUrl;
                } catch (error) {
                    // If URL construction fails, keep the original href
                    absoluteUrl = href;
                }

                linkData.push({
                    text: text,
                    href: href,
                    absoluteUrl: absoluteUrl,
                    isRelative: !href.startsWith('http://') && !href.startsWith('https://') && !href.startsWith('//')
                });
            });

            return linkData;
        }, selector, url);

        console.log(`Found ${links.length} links in the specified element`);

        // Extract just the absolute URLs for simple array format
        const absoluteUrls = links.map(link => link.absoluteUrl);

        return {
            success: true,
            url: url,
            selector: selector,
            title: await page.title(),
            linksCount: links.length,
            links: links, // Full link objects for detailed info
            absoluteUrls: absoluteUrls // Simple array of absolute URLs
        };

    } catch (error) {
        console.error('Error extracting links:', error.message);
        return {
            success: false,
            error: error.message,
            url: url,
            selector: selector
        };
    } finally {
        if (browser) {
            await browser.close();
            console.log('Browser closed.');
        }
    }
}

/**
 * Display the extracted links in a formatted way
 * @param {Array} links - Array of link objects
 */
function displayLinks(links) {
    if (links.length === 0) {
        console.log('No links found.');
        return;
    }

    console.log('\n=== EXTRACTED LINKS ===\n');
    
    links.forEach((link, index) => {
        console.log(`${index + 1}. "${link.text}"`);
        console.log(`   Original: ${link.href}`);
        console.log(`   Absolute: ${link.absoluteUrl}`);
        console.log(`   Type: ${link.isRelative ? 'Relative' : 'Absolute'}`);
        console.log('');
    });
}

// Main function to run the script
async function main() {
    const args = process.argv.slice(2);
    
    if (args.length < 2) {
        console.log('Usage: node link-extractor.js <URL> <CSS_SELECTOR> [options]');
        console.log('');
        console.log('Parameters:');
        console.log('  URL           The web page URL to scrape');
        console.log('  CSS_SELECTOR  CSS selector for the DOM element to search within');
        console.log('');
        console.log('Options:');
        console.log('  --headless=false    Run browser in visible mode');
        console.log('  --wait=<ms>         Wait time in milliseconds (default: 2000)');
        console.log('  --json              Output results as JSON');
        console.log('  --array             Output only absolute URLs as array');
        console.log('');
        console.log('Examples:');
        console.log('  node link-extractor.js https://example.com "nav"');
        console.log('  node link-extractor.js https://github.com ".markdown-body" --json');
        console.log('  node link-extractor.js https://news.ycombinator.com ".itemlist" --wait=3000');
        console.log('  node link-extractor.js https://stackoverflow.com "#questions" --headless=false');
        console.log('  node link-extractor.js https://example.com "nav" --array');
        process.exit(1);
    }

    const url = args[0];
    const selector = args[1];
    const options = {};
    let outputJson = false;
    let outputArray = false;

    // Parse command line options
    args.slice(2).forEach(arg => {
        if (arg.startsWith('--headless=')) {
            options.headless = arg.split('=')[1] !== 'false';
        } else if (arg.startsWith('--wait=')) {
            options.waitTime = parseInt(arg.split('=')[1]) || 2000;
        } else if (arg === '--json') {
            outputJson = true;
        } else if (arg === '--array') {
            outputArray = true;
        }
    });

    // Validate URL
    try {
        new URL(url);
    } catch (error) {
        console.error('Invalid URL provided:', url);
        process.exit(1);
    }

    console.log('Starting link extraction...');
    console.log(`URL: ${url}`);
    console.log(`Selector: ${selector}`);
    console.log('');

    const result = await extractLinks(url, selector, options);
    
    if (result.success) {
        console.log('✅ Link extraction completed successfully!');
        
        if (outputArray) {
            console.log(JSON.stringify(result.absoluteUrls, null, 2));
        } else if (outputJson) {
            console.log(JSON.stringify(result, null, 2));
        } else {
            displayLinks(result.links);
            console.log(`Total links found: ${result.linksCount}`);
        }
    } else {
        console.log('❌ Failed to extract links');
        console.error('Error:', result.error);
        process.exit(1);
    }
}

// Export the function for use in other modules
module.exports = { extractLinks, displayLinks };

// Run the script if called directly
if (require.main === module) {
    main().catch(console.error);
}
