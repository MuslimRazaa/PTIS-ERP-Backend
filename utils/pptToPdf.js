const libre = require('libreoffice-convert');
const fs = require('fs').promises;
const path = require('path');
const { promisify } = require('util');

const libreConvert = promisify(libre.convert);

/**
 * Convert PPT/PPTX file to PDF
 * @param {string} pptPath - Full path to the PPT file
 * @param {string} outputDir - Directory to save the PDF (default: uploads/pdfs/)
 * @returns {Promise<string>} - Path to the generated PDF file
 */
async function convertPptToPdf(pptPath, outputDir = null) {
  try {
    console.log(`Converting PPT to PDF: ${pptPath}`);
    
    // Read the PPT file
    const pptBuffer = await fs.readFile(pptPath);
    
    // Convert to PDF
    const pdfBuffer = await libreConvert(pptBuffer, '.pdf', undefined);
    
    // Determine output directory
    const pdfDir = outputDir || path.join(__dirname, '../uploads/pdfs');
    
    // Create pdfs directory if it doesn't exist
    try {
      await fs.mkdir(pdfDir, { recursive: true });
    } catch (err) {
      if (err.code !== 'EEXIST') throw err;
    }
    
    // Generate PDF filename
    const pptFilename = path.basename(pptPath);
    const pdfFilename = pptFilename.replace(/\.(ppt|pptx)$/i, '.pdf');
    const pdfPath = path.join(pdfDir, pdfFilename);
    
    // Write PDF file
    await fs.writeFile(pdfPath, pdfBuffer);
    
    console.log(`PDF generated successfully: ${pdfPath}`);
    
    // Return relative path for database storage
    return `uploads/pdfs/${pdfFilename}`;
  } catch (error) {
    console.error('Error converting PPT to PDF:', error);
    throw new Error(`PPT to PDF conversion failed: ${error.message}`);
  }
}

module.exports = { convertPptToPdf };
