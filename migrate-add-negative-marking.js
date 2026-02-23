const pool = require('./db');

async function addNegativeMarkingColumn() {
  try {
    console.log('Adding negative_marking column to courses table...');
    
    // Check if column already exists
    const [columns] = await pool.query(`
      SHOW COLUMNS FROM courses LIKE 'negative_marking'
    `);
    
    if (columns.length > 0) {
      console.log('negative_marking column already exists!');
      return true;
    }
    
    // Add negative_marking column
    await pool.query(`
      ALTER TABLE courses 
      ADD COLUMN negative_marking DECIMAL(3,2) DEFAULT 0.00 AFTER is_published
    `);
    
    console.log('negative_marking column added successfully!');
    console.log('Default value is 0.00 (disabled). Use 0.25 for -0.25 marks per wrong answer.');
    return true;
  } catch (error) {
    console.error('Migration failed:', error);
    return false;
  }
}

module.exports = addNegativeMarkingColumn;
