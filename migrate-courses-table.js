const pool = require('./db');

async function migrateCourses() {
  try {
    console.log('Dropping old courses table...');
    await pool.query('DROP TABLE IF EXISTS courses');
    console.log('Courses table dropped successfully');
    
    console.log('Creating new courses table with standard_id...');
    await pool.query(`
      CREATE TABLE courses (
        id INT AUTO_INCREMENT PRIMARY KEY,
        course_title VARCHAR(255) NOT NULL,
        course_thumbnail VARCHAR(255) NOT NULL,
        credit_hours INT NOT NULL,
        duration_weeks INT,
        course_owner VARCHAR(255),
        course_category VARCHAR(100) NOT NULL,
        standard_id INT NOT NULL,
        prerequisites TEXT,
        course_description TEXT NOT NULL,
        primary_ppt VARCHAR(255),
        course_videos JSON,
        is_published BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (standard_id) REFERENCES standards(id) ON DELETE RESTRICT
      )
    `);
    
    console.log('New courses table created successfully!');
    console.log('Migration complete. You can now restart your server.');
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

migrateCourses();
