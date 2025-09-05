const { batchProcess } = require("../scripts/batch-processor");

/**
 * Example script showing how to use the batch processor
 */
async function example() {
    console.log('=== Example: Batch processing multiple URLs ===');
    
    // Example URLs to process
    const urls = [
        'https://example.com',
        'https://httpbin.org/html'  // Simple test page
    ];
    
    // Example 1: Generate PDFs only
    console.log('\n--- Generating PDFs ---');
    const result1 = await batchProcess(urls, {
        pdf: true,
        screenshot: false,
        headless: true,
        waitTime: 1000,
        outputDir: 'output/example-pdfs'
    });
    
    console.log(`PDFs generated: ${result1.successful}/${result1.totalProcessed}`);

    // Example 2: Generate both PDFs and screenshots
    console.log('\n--- Generating PDFs and Screenshots ---');
    const result2 = await batchProcess(['https://example.com'], {
        pdf: true,
        screenshot: true,
        headless: true,
        waitTime: 2000,
        outputDir: 'output/example-both'
    });
    
    console.log(`Files generated: ${result2.successful}/${result2.totalProcessed}`);

    console.log('\nExample completed! Check the output directories.');
}

// Run the example
if (require.main === module) {
    example().catch(console.error);
}
