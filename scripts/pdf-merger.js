const fs = require('fs');
const path = require('path');
const { PDFDocument, rgb } = require('pdf-lib');

/**
 * Merge multiple PDF files into a single PDF
 * @param {Array} pdfPaths - Array of PDF file paths to merge
 * @param {string} outputPath - Path for the merged PDF output
 * @param {Object} options - Merge options
 */
async function mergePDFs(pdfPaths, outputPath, options = {}) {
    const {
        addPageNumbers = false,
        addBookmarks = true,
        verbose = true
    } = options;

    try {
        if (verbose) {
            console.log(`📄 Merging ${pdfPaths.length} PDFs...`);
        }

        // Create a new PDF document
        const mergedPdf = await PDFDocument.create();

        // Track bookmarks for table of contents
        const bookmarks = [];
        let currentPageNumber = 1;

        for (let i = 0; i < pdfPaths.length; i++) {
            const pdfPath = pdfPaths[i];
            
            if (!fs.existsSync(pdfPath)) {
                console.warn(`⚠️  File not found, skipping: ${pdfPath}`);
                continue;
            }

            if (verbose) {
                console.log(`📖 Processing: ${path.basename(pdfPath)}`);
            }

            try {
                // Read the PDF file
                const pdfBytes = fs.readFileSync(pdfPath);
                const pdf = await PDFDocument.load(pdfBytes);
                
                // Get all page indices
                const pageIndices = pdf.getPageIndices();
                
                // Copy pages from source to merged PDF
                const copiedPages = await mergedPdf.copyPages(pdf, pageIndices);
                
                // Add each page to the merged document
                copiedPages.forEach((page) => {
                    mergedPdf.addPage(page);
                });

                // Create bookmark entry
                if (addBookmarks) {
                    const fileName = path.basename(pdfPath, '.pdf');
                    bookmarks.push({
                        title: fileName.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
                        pageNumber: currentPageNumber,
                        pageCount: pageIndices.length
                    });
                }

                currentPageNumber += pageIndices.length;

                if (verbose) {
                    console.log(`✅ Added ${pageIndices.length} pages from ${path.basename(pdfPath)}`);
                }

            } catch (error) {
                console.error(`❌ Error processing ${pdfPath}:`, error.message);
                continue;
            }
        }

        // Add page numbers if requested
        if (addPageNumbers) {
            if (verbose) {
                console.log('📝 Adding page numbers...');
            }
            await addPageNumbersToDocument(mergedPdf);
        }

        // Create table of contents if bookmarks are enabled
        if (addBookmarks && bookmarks.length > 0) {
            if (verbose) {
                console.log('📚 Creating table of contents...');
            }
            await addTableOfContents(mergedPdf, bookmarks);
        }

        // Save the merged PDF
        const pdfBytes = await mergedPdf.save();
        fs.writeFileSync(outputPath, pdfBytes);

        if (verbose) {
            console.log(`✅ Merged PDF saved: ${outputPath}`);
            console.log(`📊 Total pages: ${mergedPdf.getPageCount()}`);
            console.log(`💾 File size: ${(pdfBytes.length / 1024 / 1024).toFixed(2)} MB`);
        }

        return {
            success: true,
            outputPath: outputPath,
            totalPages: mergedPdf.getPageCount(),
            fileSize: pdfBytes.length,
            bookmarks: bookmarks
        };

    } catch (error) {
        console.error('💥 Error merging PDFs:', error.message);
        return {
            success: false,
            error: error.message
        };
    }
}

/**
 * Add page numbers to all pages in the document
 * @param {PDFDocument} pdfDoc - The PDF document
 */
async function addPageNumbersToDocument(pdfDoc) {
    const pages = pdfDoc.getPages();
    const totalPages = pages.length;

    pages.forEach((page, index) => {
        const { width, height } = page.getSize();
        const pageNumber = index + 1;
        
        page.drawText(`${pageNumber} / ${totalPages}`, {
            x: width - 100,
            y: 20,
            size: 10,
            color: rgb(0.5, 0.5, 0.5)
        });
    });
}

/**
 * Add a table of contents page at the beginning
 * @param {PDFDocument} pdfDoc - The PDF document
 * @param {Array} bookmarks - Array of bookmark objects
 */
async function addTableOfContents(pdfDoc, bookmarks) {
    const tocPage = pdfDoc.insertPage(0);
    const { width, height } = tocPage.getSize();
    
    // Title
    tocPage.drawText('Table of Contents', {
        x: 50,
        y: height - 80,
        size: 20,
        color: rgb(0, 0, 0)
    });

    // Bookmark entries
    let yPosition = height - 140;
    bookmarks.forEach((bookmark, index) => {
        if (yPosition < 80) return; // Don't overflow page
        
        tocPage.drawText(`${bookmark.title}`, {
            x: 70,
            y: yPosition,
            size: 12,
            color: rgb(0, 0, 0)
        });
        
        tocPage.drawText(`Page ${bookmark.pageNumber + 1}`, {
            x: width - 120,
            y: yPosition,
            size: 12,
            color: rgb(0.3, 0.3, 0.3)
        });
        
        yPosition -= 25;
    });
}

/**
 * Find all PDF files in a directory
 * @param {string} directory - Directory to search
 * @param {boolean} recursive - Whether to search recursively
 */
function findPDFsInDirectory(directory, recursive = false) {
    const pdfs = [];
    
    if (!fs.existsSync(directory)) {
        throw new Error(`Directory not found: ${directory}`);
    }

    const items = fs.readdirSync(directory);
    
    for (const item of items) {
        const fullPath = path.join(directory, item);
        const stat = fs.statSync(fullPath);
        
        if (stat.isFile() && path.extname(item).toLowerCase() === '.pdf') {
            pdfs.push(fullPath);
        } else if (stat.isDirectory() && recursive) {
            pdfs.push(...findPDFsInDirectory(fullPath, true));
        }
    }
    
    return pdfs.sort(); // Sort alphabetically
}

// Main function to run the script
async function main() {
    const args = process.argv.slice(2);
    
    if (args.length === 0) {
        console.log('Usage: node pdf-merger.js <INPUT> <OUTPUT> [options]');
        console.log('');
        console.log('Parameters:');
        console.log('  INPUT    Directory containing PDFs or comma-separated PDF file paths');
        console.log('  OUTPUT   Output path for merged PDF');
        console.log('');
        console.log('Options:');
        console.log('  --page-numbers       Add page numbers to all pages');
        console.log('  --no-bookmarks       Disable table of contents generation');
        console.log('  --recursive          Search subdirectories for PDFs');
        console.log('  --quiet              Reduce output verbosity');
        console.log('');
        console.log('Examples:');
        console.log('  # Merge all PDFs in output directory');
        console.log('  node pdf-merger.js output merged-handbook.pdf');
        console.log('');
        console.log('  # Merge specific PDFs');
        console.log('  node pdf-merger.js "file1.pdf,file2.pdf,file3.pdf" combined.pdf');
        console.log('');
        console.log('  # Merge with page numbers and search subdirectories');
        console.log('  node pdf-merger.js output handbook.pdf --page-numbers --recursive');
        process.exit(1);
    }

    const input = args[0];
    const output = args[1] || 'merged.pdf';
    const options = {
        addPageNumbers: false,
        addBookmarks: true,
        recursive: false,
        verbose: true
    };

    // Parse command line options
    args.slice(2).forEach(arg => {
        if (arg === '--page-numbers') {
            options.addPageNumbers = true;
        } else if (arg === '--no-bookmarks') {
            options.addBookmarks = false;
        } else if (arg === '--recursive') {
            options.recursive = true;
        } else if (arg === '--quiet') {
            options.verbose = false;
        }
    });

    let pdfPaths = [];

    try {
        // Determine if input is a directory or comma-separated files
        if (input.includes(',')) {
            // Comma-separated file paths
            pdfPaths = input.split(',').map(p => p.trim());
        } else if (fs.existsSync(input) && fs.statSync(input).isDirectory()) {
            // Directory
            console.log(`📁 Searching for PDFs in: ${input}`);
            pdfPaths = findPDFsInDirectory(input, options.recursive);
            console.log(`Found ${pdfPaths.length} PDF files`);
        } else {
            // Single file
            pdfPaths = [input];
        }

        if (pdfPaths.length === 0) {
            console.error('❌ No PDF files found to merge');
            process.exit(1);
        }

        console.log(`📋 Merging ${pdfPaths.length} PDFs into: ${output}`);
        
        const result = await mergePDFs(pdfPaths, output, options);
        
        if (result.success) {
            console.log('\n✅ PDF merge completed successfully!');
            if (result.bookmarks && result.bookmarks.length > 0) {
                console.log('\n📚 Table of Contents:');
                result.bookmarks.forEach(bookmark => {
                    console.log(`  - ${bookmark.title} (Page ${bookmark.pageNumber + 1})`);
                });
            }
        } else {
            console.error('\n❌ PDF merge failed');
            process.exit(1);
        }

    } catch (error) {
        console.error('💥 Fatal error:', error.message);
        process.exit(1);
    }
}

// Export functions for use in other modules
module.exports = { mergePDFs, findPDFsInDirectory };

// Run the script if called directly
if (require.main === module) {
    main().catch(console.error);
}
