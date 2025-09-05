const { extractLinks, displayLinks } = require('../scripts/link-extractor');

/**
 * Example script showing how to use the link extractor
 */
async function example() {
    console.log('=== Example: Extracting links from GitHub navigation ===');
    
    // Example 1: Extract navigation links from GitHub
    const result1 = await extractLinks('https://github.com', 'header nav', {
        headless: true,
        waitTime: 3000
    });
    
    if (result1.success) {
        console.log(`✅ Found ${result1.linksCount} links in GitHub navigation`);
        displayLinks(result1.links.slice(0, 5)); // Show first 5 links
    }

    console.log('\n=== Example: Extracting links from a specific div ===');
    
    // Example 2: Extract links from a content area
    const result2 = await extractLinks('https://example.com', 'body', {
        headless: true,
        waitTime: 2000
    });
    
    if (result2.success) {
        console.log(`✅ Found ${result2.linksCount} links in body`);
        
        // Show the absolute URLs array
        console.log('\n=== Absolute URLs Array ===');
        console.log(result2.absoluteUrls);
        
        // Show the detailed data structure
        console.log('\n=== Full JSON Output Example ===');
        console.log(JSON.stringify(result2.links.slice(0, 2), null, 2));
    }

    console.log('\nExamples completed!');
}

// Run the example
example().catch(console.error);
