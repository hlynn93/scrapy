const { openWebPage } = require('./web-scraper');
const fs = require('fs');
const path = require('path');

/**
 * Batch process multiple URLs to generate PDFs or screenshots
 * @param {Array} urls - Array of URLs to process
 * @param {Object} options - Processing options
 */
async function batchProcess(urls, options = {}) {
    const {
        pdf = true,
        screenshot = false,
        headless = true,
        waitTime = 2000,
        concurrent = 1, // Number of concurrent browser instances
        outputDir = 'output',
        verbose = true
    } = options;

    // Ensure output directory exists
    if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
    }

    const results = [];
    const totalUrls = urls.length;
    let completed = 0;
    let failed = 0;

    console.log(`🚀 Starting batch processing of ${totalUrls} URLs...`);
    console.log(`Settings: PDF=${pdf}, Screenshot=${screenshot}, Concurrent=${concurrent}`);
    console.log(`Output directory: ${outputDir}`);
    console.log('');

    // Process URLs in batches based on concurrent setting
    for (let i = 0; i < urls.length; i += concurrent) {
        const batch = urls.slice(i, i + concurrent);
        const batchPromises = batch.map(async (url, index) => {
            const batchIndex = i + index + 1;
            
            try {
                if (verbose) {
                    console.log(`[${batchIndex}/${totalUrls}] Processing: ${url}`);
                }

                const result = await openWebPage(url, {
                    headless,
                    waitTime,
                    pdf,
                    screenshot,
                    // Override default paths to use custom output directory
                    pdfPath: pdf ? path.join(outputDir, `${extractSlug(url)}.pdf`) : undefined,
                    screenshotPath: screenshot ? path.join(outputDir, `${extractSlug(url)}-screenshot.png`) : undefined
                });

                if (result.success) {
                    completed++;
                    if (verbose) {
                        console.log(`✅ [${batchIndex}/${totalUrls}] Completed: ${result.title}`);
                    }
                } else {
                    failed++;
                    console.error(`❌ [${batchIndex}/${totalUrls}] Failed: ${url} - ${result.error}`);
                }

                return {
                    url,
                    success: result.success,
                    title: result.title || 'Unknown',
                    error: result.error || null,
                    index: batchIndex
                };

            } catch (error) {
                failed++;
                console.error(`❌ [${batchIndex}/${totalUrls}] Error processing ${url}:`, error.message);
                return {
                    url,
                    success: false,
                    title: 'Unknown',
                    error: error.message,
                    index: batchIndex
                };
            }
        });

        // Wait for current batch to complete before starting next batch
        const batchResults = await Promise.all(batchPromises);
        results.push(...batchResults);

        // Add small delay between batches to be respectful to servers
        if (i + concurrent < urls.length) {
            await new Promise(resolve => setTimeout(resolve, 500));
        }
    }

    console.log('');
    console.log('📊 Batch Processing Summary:');
    console.log(`Total URLs: ${totalUrls}`);
    console.log(`Completed: ${completed}`);
    console.log(`Failed: ${failed}`);
    console.log(`Success Rate: ${((completed / totalUrls) * 100).toFixed(1)}%`);

    return {
        totalProcessed: totalUrls,
        successful: completed,
        failed: failed,
        results: results
    };
}

/**
 * Extract a meaningful slug from URL for filename
 * @param {string} url - The URL to extract slug from
 */
function extractSlug(url) {
    try {
        const urlObj = new URL(url);
        let pathname = urlObj.pathname;
        
        // Remove trailing slash
        if (pathname.endsWith('/')) {
            pathname = pathname.slice(0, -1);
        }
        
        const pathParts = pathname.split('/').filter(part => part.length > 0);
        let slug = pathParts.length > 0 ? pathParts[pathParts.length - 1] : urlObj.hostname;
        
        // Clean slug to be filesystem-safe
        slug = slug.replace(/[^a-zA-Z0-9-_]/g, '-').replace(/-+/g, '-');
        
        return slug || 'page';
    } catch (error) {
        return 'page';
    }
}

/**
 * Load URLs from a file (one URL per line)
 * @param {string} filePath - Path to file containing URLs
 */
function loadUrlsFromFile(filePath) {
    try {
        const content = fs.readFileSync(filePath, 'utf8');
        return content
            .split('\n')
            .map(line => line.trim())
            .filter(line => line.length > 0 && !line.startsWith('#'));
    } catch (error) {
        throw new Error(`Failed to read URL file: ${error.message}`);
    }
}

// Main function to run the script
async function main() {
    const args = process.argv.slice(2);
    
    if (args.length === 0) {
        console.log('Usage: node batch-processor.js <URLs_OR_FILE> [options]');
        console.log('');
        console.log('Parameters:');
        console.log('  URLs_OR_FILE  Comma-separated URLs or path to file containing URLs');
        console.log('');
        console.log('Options:');
        console.log('  --pdf                Generate PDFs (default: true)');
        console.log('  --screenshot         Generate screenshots (default: false)');
        console.log('  --no-pdf             Disable PDF generation');
        console.log('  --headless=false     Run browser in visible mode');
        console.log('  --wait=<ms>          Wait time in milliseconds (default: 2000)');
        console.log('  --concurrent=<n>     Number of concurrent processes (default: 1)');
        console.log('  --output=<dir>       Output directory (default: output)');
        console.log('  --quiet              Reduce output verbosity');
        console.log('');
        console.log('Examples:');
        console.log('  # Process multiple URLs with PDFs');
        console.log('  node batch-processor.js "https://example.com,https://github.com"');
        console.log('');
        console.log('  # Process URLs from file with screenshots');
        console.log('  node batch-processor.js urls.txt --screenshot --no-pdf');
        console.log('');
        console.log('  # Process with multiple concurrent browsers');
        console.log('  node batch-processor.js urls.txt --concurrent=3 --pdf --screenshot');
        console.log('');
        console.log('  # Custom output directory');
        console.log('  node batch-processor.js "https://example.com" --output=my-pdfs');
        console.log('');
        console.log('File format (urls.txt):');
        console.log('  https://example.com');
        console.log('  https://github.com');
        console.log('  # Comments start with #');
        console.log('  https://stackoverflow.com');
        process.exit(1);
    }

    const input = args[0];
    const options = {
        pdf: true,
        screenshot: false,
        headless: true,
        waitTime: 2000,
        concurrent: 1,
        outputDir: 'output',
        verbose: true
    };

    // Parse command line options
    args.slice(1).forEach(arg => {
        if (arg === '--pdf') {
            options.pdf = true;
        } else if (arg === '--no-pdf') {
            options.pdf = false;
        } else if (arg === '--screenshot') {
            options.screenshot = true;
        } else if (arg.startsWith('--headless=')) {
            options.headless = arg.split('=')[1] !== 'false';
        } else if (arg.startsWith('--wait=')) {
            options.waitTime = parseInt(arg.split('=')[1]) || 2000;
        } else if (arg.startsWith('--concurrent=')) {
            options.concurrent = parseInt(arg.split('=')[1]) || 1;
        } else if (arg.startsWith('--output=')) {
            options.outputDir = arg.split('=')[1];
        } else if (arg === '--quiet') {
            options.verbose = false;
        }
    });

    let urls = [];

    // Determine if input is a file or comma-separated URLs
    if (input.includes(',')) {
        // Comma-separated URLs
        urls = input.split(',').map(url => url.trim());
    } else if (fs.existsSync(input)) {
        // File path
        console.log(`📁 Loading URLs from file: ${input}`);
        urls = loadUrlsFromFile(input);
        console.log(`Found ${urls.length} URLs in file`);
    } else {
        // Single URL
        urls = [input];
    }

    // Validate URLs
    const validUrls = [];
    for (const url of urls) {
        try {
            new URL(url);
            validUrls.push(url);
        } catch (error) {
            console.error(`⚠️  Invalid URL skipped: ${url}`);
        }
    }

    if (validUrls.length === 0) {
        console.error('❌ No valid URLs found to process');
        process.exit(1);
    }

    console.log(`📋 Processing ${validUrls.length} valid URLs`);

    try {
        const result = await batchProcess(validUrls, options);
        
        if (result.failed > 0) {
            console.log('\n❌ Some URLs failed to process:');
            result.results
                .filter(r => !r.success)
                .forEach(r => console.log(`  - ${r.url}: ${r.error}`));
        }

        console.log('\n✅ Batch processing completed!');
        process.exit(result.failed > 0 ? 1 : 0);

    } catch (error) {
        console.error('💥 Fatal error during batch processing:', error.message);
        process.exit(1);
    }
}

// Export functions for use in other modules
module.exports = { batchProcess, loadUrlsFromFile, extractSlug };

// Run the script if called directly
if (require.main === module) {
    main().catch(console.error);
}
