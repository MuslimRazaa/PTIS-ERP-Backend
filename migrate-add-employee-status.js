const pool = require('./db');

async function addStatusColumn() {
  try {
    console.log('Adding status column to employees table...');
    
    // Check if column already exists
    const [columns] = await pool.query(`
      SHOW COLUMNS FROM employees LIKE 'status'
    `);
    
    if (columns.length > 0) {
      console.log('Status column already exists!');
      process.exit(0);
    }
    
    // Add status column
    await pool.query(`
      ALTER TABLE employees 
      ADD COLUMN status VARCHAR(20) DEFAULT 'Active' AFTER location
    `);
    
    console.log('Status column added successfully!');
    console.log('Migration complete. You can now restart your server.');
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

addStatusColumn();
