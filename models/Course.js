const pool = require('../db');

class Course {
  // Create courses table if it doesn't exist
  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS courses (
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
    `;
    try {
      await pool.query(query);
      console.log('Courses table ready');
    } catch (error) {
      console.error('Error creating courses table:', error);
      throw error;
    }
  }

  // Add a new course
  static async create(courseData) {
    const {
      course_title,
      course_thumbnail,
      credit_hours,
      duration_weeks,
      course_owner,
      course_category,
      standard_id,
      prerequisites,
      course_description,
      primary_ppt,
      pdf_path,
      course_videos,
      is_published,
      negative_marking
    } = courseData;

    const query = `
      INSERT INTO courses (
        course_title, 
        course_thumbnail, 
        credit_hours, 
        duration_weeks, 
        course_owner, 
        course_category, 
        standard_id, 
        prerequisites, 
        course_description, 
        primary_ppt,
        pdf_path,
        course_videos, 
        is_published,
        negative_marking
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    try {
      const [result] = await pool.query(query, [
        course_title,
        course_thumbnail,
        credit_hours,
        duration_weeks || null,
        course_owner || null,
        course_category,
        standard_id,
        prerequisites || null,
        course_description,
        primary_ppt || null,
        pdf_path || null,
        course_videos ? JSON.stringify(course_videos) : null,
        is_published || false,
        negative_marking || 0.00
      ]);

      return { id: result.insertId, ...courseData };
    } catch (error) {
      console.error('Error creating course:', error);
      throw error;
    }
  }

  // Get all courses
  static async getAll() {
    try {
      const [rows] = await pool.query(`
        SELECT c.*, s.standard_name, s.short_name as standard_short_name
        FROM courses c
        LEFT JOIN standards s ON c.standard_id = s.id
        ORDER BY c.created_at DESC
      `);
      return rows.map(row => {
        let videos = [];
        if (row.course_videos) {
          try {
            videos = typeof row.course_videos === 'string' 
              ? JSON.parse(row.course_videos) 
              : row.course_videos;
          } catch (e) {
            console.warn(`Failed to parse course_videos for course ${row.id}:`, e.message);
            videos = [];
          }
        }
        return {
          ...row,
          course_videos: videos
        };
      });
    } catch (error) {
      console.error('Error fetching courses:', error);
      throw error;
    }
  }

  // Get course by ID
  static async getById(id) {
    try {
      const [rows] = await pool.query(`
        SELECT c.*, s.standard_name, s.short_name as standard_short_name
        FROM courses c
        LEFT JOIN standards s ON c.standard_id = s.id
        WHERE c.id = ?
      `, [id]);
      if (rows.length === 0) return null;
      
      const course = rows[0];
      let videos = [];
      if (course.course_videos) {
        try {
          videos = typeof course.course_videos === 'string'
            ? JSON.parse(course.course_videos)
            : course.course_videos;
        } catch (e) {
          console.warn(`Failed to parse course_videos for course ${id}:`, e.message);
          videos = [];
        }
      }
      return {
        ...course,
        course_videos: videos
      };
    } catch (error) {
      console.error('Error fetching course:', error);
      throw error;
    }
  }

  // Update course
  static async update(id, courseData) {
    const fields = [];
    const values = [];

    Object.keys(courseData).forEach(key => {
      if (courseData[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(key === 'course_videos' ? JSON.stringify(courseData[key]) : courseData[key]);
      }
    });

    if (fields.length === 0) {
      throw new Error('No fields to update');
    }

    values.push(id);
    const query = `UPDATE courses SET ${fields.join(', ')} WHERE id = ?`;

    try {
      const [result] = await pool.query(query, values);
      return result.affectedRows > 0;
    } catch (error) {
      console.error('Error updating course:', error);
      throw error;
    }
  }

  // Delete course
  static async delete(id) {
    try {
      const [result] = await pool.query('DELETE FROM courses WHERE id = ?', [id]);
      return result.affectedRows > 0;
    } catch (error) {
      console.error('Error deleting course:', error);
      throw error;
    }
  }
}

module.exports = Course;
