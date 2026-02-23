const pool = require('./db');

async function addPdfPathColumn() {
  try {
    console.log('Adding pdf_path column to courses table...');
    
    // Check if column already exists
    const [columns] = await pool.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'courses'
      AND COLUMN_NAME = 'pdf_path'
    `);

    if (columns.length > 0) {
      console.log('pdf_path column already exists!');
      return;
    }

    // Add the column
    await pool.query(`
      ALTER TABLE courses 
      ADD COLUMN pdf_path VARCHAR(255) DEFAULT NULL
      AFTER primary_ppt
    `);

    console.log('pdf_path column added successfully!');
  } catch (error) {
    console.error('Error adding pdf_path column:', error);
    throw error;
  }
}

module.exports = addPdfPathColumn;
