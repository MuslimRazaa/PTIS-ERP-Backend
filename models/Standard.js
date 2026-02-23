const pool = require('../db');

class Standard {
  // Create standards table if it doesn't exist
  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS standards (
        id INT AUTO_INCREMENT PRIMARY KEY,
        standard_name VARCHAR(255) NOT NULL,
        short_name VARCHAR(100) NOT NULL,
        conducted_questions INT NOT NULL,
        passing_criteria INT NOT NULL,
        time_limit INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `;
    try {
      await pool.query(query);
      console.log('Standards table ready');
    } catch (error) {
      console.error('Error creating standards table:', error);
      throw error;
    }
  }

  // Add a new standard
  static async create(standardData) {
    const {
      standard_name,
      short_name,
      conducted_questions,
      passing_criteria,
      time_limit
    } = standardData;

    const query = `
      INSERT INTO standards (
        standard_name, 
        short_name, 
        conducted_questions, 
        passing_criteria, 
        time_limit
      ) VALUES (?, ?, ?, ?, ?)
    `;

    try {
      const [result] = await pool.query(query, [
        standard_name,
        short_name,
        conducted_questions,
        passing_criteria,
        time_limit
      ]);

      return { id: result.insertId, ...standardData };
    } catch (error) {
      console.error('Error creating standard:', error);
      throw error;
    }
  }

  // Get all standards
  static async getAll() {
    try {
      const [rows] = await pool.query('SELECT * FROM standards ORDER BY created_at DESC');
      return rows;
    } catch (error) {
      console.error('Error fetching standards:', error);
      throw error;
    }
  }

  // Get standard by ID
  static async getById(id) {
    try {
      const [rows] = await pool.query('SELECT * FROM standards WHERE id = ?', [id]);
      return rows.length > 0 ? rows[0] : null;
    } catch (error) {
      console.error('Error fetching standard:', error);
      throw error;
    }
  }

  // Update standard
  static async update(id, standardData) {
    const fields = [];
    const values = [];

    Object.keys(standardData).forEach(key => {
      if (standardData[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(standardData[key]);
      }
    });

    if (fields.length === 0) {
      throw new Error('No fields to update');
    }

    values.push(id);
    const query = `UPDATE standards SET ${fields.join(', ')} WHERE id = ?`;

    try {
      const [result] = await pool.query(query, values);
      return result.affectedRows > 0;
    } catch (error) {
      console.error('Error updating standard:', error);
      throw error;
    }
  }

  // Delete standard
  static async delete(id) {
    try {
      const [result] = await pool.query('DELETE FROM standards WHERE id = ?', [id]);
      return result.affectedRows > 0;
    } catch (error) {
      console.error('Error deleting standard:', error);
      throw error;
    }
  }
}

module.exports = Standard;
