const pool = require('./db');

async function addPermissionColumns() {
  console.log('Adding permission columns to employees table...');
  
  try {
    // Check existing columns
    const [existingColumns] = await pool.query('DESCRIBE employees');
    const columnNames = existingColumns.map(col => col.Field);
    
    // Add columns only if they don't exist
    const columnsToAdd = [
      { name: 'lms_access', query: 'ALTER TABLE employees ADD COLUMN lms_access TINYINT(1) DEFAULT 0' },
      { name: 'portal_access', query: 'ALTER TABLE employees ADD COLUMN portal_access TINYINT(1) DEFAULT 0' },
      { name: 'cvs_access', query: 'ALTER TABLE employees ADD COLUMN cvs_access TINYINT(1) DEFAULT 0' },
      { name: 'reports_access', query: 'ALTER TABLE employees ADD COLUMN reports_access TINYINT(1) DEFAULT 0' }
    ];
    
    for (const col of columnsToAdd) {
      if (!columnNames.includes(col.name)) {
        await pool.query(col.query);
        console.log(`✓ Added column: ${col.name}`);
      } else {
        console.log(`  Column ${col.name} already exists, skipping...`);
      }
    }
    
    // Show updated table structure
    const [columns] = await pool.query('DESCRIBE employees');
    console.log('\nUpdated table structure (permission columns):');
    columns.forEach(col => {
      if (col.Field.includes('access')) {
        console.log(`  - ${col.Field}: ${col.Type} (Default: ${col.Default})`);
      }
    });
    
    console.log('\n✓ Migration completed!');
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

addPermissionColumns();
