# Web Scraper with Puppeteer

A comprehensive Node.js web scraping toolkit built with Puppeteer that includes:
- **Web Scraper**: Opens web pages, takes screenshots, and generates PDFs
- **Link Extractor**: Extracts and processes links from specific DOM elements
- **Batch Processor**: Processes multiple URLs simultaneously
- **PDF Merger**: Combines multiple PDFs into a single document

## Installation

The project is already set up with all dependencies. Puppeteer is installed and ready to use.

## Web Scraper Usage

### Command Line Usage

Basic syntax:
```bash
node scripts/web-scraper.js <URL> [options]
```

#### Examples:

1. **Open a basic web page:**
   ```bash
   node scripts/web-scraper.js https://example.com
   ```

2. **Open with visible browser (non-headless):**
   ```bash
   node scripts/web-scraper.js https://google.com --headless=false
   ```

3. **Take a screenshot:**
   ```bash
   node scripts/web-scraper.js https://github.com --screenshot
   ```

4. **Generate PDF:**
   ```bash
   node scripts/web-scraper.js https://example.com --pdf
   ```

5. **Combined options:**
   ```bash
   node scripts/web-scraper.js https://news.ycombinator.com --headless=false --screenshot --pdf --wait=3000
   ```

## Link Extractor Usage

### Command Line Usage

Basic syntax:
```bash
node scripts/link-extractor.js <URL> <CSS_SELECTOR> [options]
```

#### Examples:

1. **Extract navigation links:**
   ```bash
   node scripts/link-extractor.js https://example.com "nav"
   ```

2. **Extract links from a specific div:**
   ```bash
   node scripts/link-extractor.js https://github.com ".markdown-body"
   ```

3. **Output as JSON:**
   ```bash
   node scripts/link-extractor.js https://stackoverflow.com "#questions" --json
   ```

4. **Visible browser mode:**
   ```bash
   node scripts/link-extractor.js https://news.ycombinator.com ".itemlist" --headless=false --wait=3000
   ```

#### Available Options:

- `--headless=false` - Run browser in visible mode (default: true)
- `--wait=<ms>` - Wait time in milliseconds before extracting (default: 2000)
- `--json` - Output results as JSON instead of formatted text

## Batch Processor Usage

Process multiple URLs at once to generate PDFs or screenshots.

### Command Line Usage

Basic syntax:
```bash
node scripts/batch-processor.js <URLs_OR_FILE> [options]
```

#### Examples:

1. **Process multiple URLs:**
   ```bash
   node scripts/batch-processor.js "https://example.com,https://github.com"
   ```

2. **Process URLs from file:**
   ```bash
   node scripts/batch-processor.js urls.txt --pdf --screenshot
   ```

3. **Concurrent processing:**
   ```bash
   node scripts/batch-processor.js urls.txt --concurrent=3 --pdf
   ```

4. **Custom output directory:**
   ```bash
   node scripts/batch-processor.js urls.txt --output=my-pdfs
   ```

#### File Format (urls.txt):
```
https://example.com
https://github.com
# Comments start with #
https://stackoverflow.com
```

## PDF Merger Usage

Combine multiple PDFs into a single document with table of contents.

### Command Line Usage

Basic syntax:
```bash
node scripts/pdf-merger.js <INPUT> <OUTPUT> [options]
```

#### Examples:

1. **Merge all PDFs in directory:**
   ```bash
   node scripts/pdf-merger.js output merged-handbook.pdf
   ```

2. **Merge specific PDFs:**
   ```bash
   node scripts/pdf-merger.js "file1.pdf,file2.pdf,file3.pdf" combined.pdf
   ```

3. **Add page numbers and table of contents:**
   ```bash
   node scripts/pdf-merger.js output handbook.pdf --page-numbers
   ```

4. **Search subdirectories:**
   ```bash
   node scripts/pdf-merger.js docs merged.pdf --recursive
   ```

### NPM Scripts

You can also use the npm scripts:

```bash
# Batch processing
npm run batch urls.txt -- --pdf --screenshot

# PDF merging
npm run merge-pdfs output handbook.pdf -- --page-numbers
```

### Programmatic Usage

You can also import and use the `openWebPage` function in your own scripts:

```javascript
const { openWebPage } = require('./scripts/web-scraper');

async function myScript() {
    const result = await openWebPage('https://example.com', {
        headless: true,
        screenshot: true,
        waitTime: 3000
    });
    
    if (result.success) {
        console.log('Page title:', result.title);
        console.log('Final URL:', result.url);
    }
}
```

### Running the Example

To see the scraper in action with some examples:

```bash
node examples/example.js
```

## Features

- ✅ Open any web page with Puppeteer
- ✅ Headless and non-headless modes
- ✅ Screenshot functionality (saved to `output/` folder)
- ✅ PDF generation (saved to `output/` folder)
- ✅ Configurable wait times
- ✅ Error handling and validation
- ✅ Command-line interface
- ✅ Programmatic API
- ✅ Network idle detection for better page loading
- ✅ Automatic filename generation from URL slugs
- ✅ Organized file storage in output directory

## Project Structure

```
scrapy/
├── package.json                    # Project configuration and dependencies
├── scripts/                       # Main scripts directory
│   ├── web-scraper.js             # Main scraper script
│   ├── link-extractor.js          # Link extraction script
│   ├── batch-processor.js         # Batch processing script
│   └── pdf-merger.js              # PDF merging script
├── examples/                      # Example usage scripts
│   ├── example.js                 # Web scraper usage examples
│   ├── link-extractor-example.js  # Link extractor usage examples
│   └── batch-example.js           # Batch processor usage examples
├── output/                        # Generated files (PDFs, screenshots)
│   ├── *.pdf                      # Generated PDF files
│   └── *-screenshot.png           # Generated screenshot files
├── example-urls.txt               # Example URLs for batch processing
├── .gitignore                     # Git ignore rules
└── README.md                      # This file
```

## Requirements

- Node.js (v14 or higher recommended)
- The Puppeteer package (automatically installs Chromium)

## Extending the Scraper

The `web-scraper.js` file is designed to be easily extensible. You can add more functionality such as:

- Text extraction
- Link crawling
- Form interaction
- Data extraction
- PDF generation
- Performance monitoring

## Troubleshooting

If you encounter issues:

1. **Permission errors**: The script includes sandbox flags for better compatibility
2. **Timeout errors**: Increase the wait time or check your internet connection
3. **Memory issues**: Use headless mode for better performance

## Dependencies

- **puppeteer**: ^24.19.0 - Web automation and scraping
