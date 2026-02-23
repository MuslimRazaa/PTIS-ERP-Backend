const pool = require('../db');

class Department {
  // Create departments table if it doesn't exist
  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS departments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `;
    try {
      await pool.query(query);
      console.log('Departments table ready');
    } catch (error) {
      console.error('Error creating departments table:', error);
      throw error;
    }
  }

  // Add a new department
  static async create(departmentData) {
    const { name } = departmentData;

    const query = `INSERT INTO departments (name) VALUES (?)`;

    try {
      const [result] = await pool.query(query, [name]);
      return { id: result.insertId, name };
    } catch (error) {
      console.error('Error creating department:', error);
      throw error;
    }
  }

  // Get all departments
  static async getAll() {
    try {
      const [rows] = await pool.query('SELECT * FROM departments ORDER BY name ASC');
      return rows;
    } catch (error) {
      console.error('Error fetching departments:', error);
      throw error;
    }
  }

  // Get department by ID
  static async getById(id) {
    try {
      const [rows] = await pool.query('SELECT * FROM departments WHERE id = ?', [id]);
      return rows.length > 0 ? rows[0] : null;
    } catch (error) {
      console.error('Error fetching department:', error);
      throw error;
    }
  }

  // Update department
  static async update(id, departmentData) {
    const { name } = departmentData;
    const query = `UPDATE departments SET name = ? WHERE id = ?`;

    try {
      const [result] = await pool.query(query, [name, id]);
      return result.affectedRows > 0;
    } catch (error) {
      console.error('Error updating department:', error);
      throw error;
    }
  }

  // Delete department
  static async delete(id) {
    try {
      const [result] = await pool.query('DELETE FROM departments WHERE id = ?', [id]);
      return result.affectedRows > 0;
    } catch (error) {
      console.error('Error deleting department:', error);
      throw error;
    }
  }
}

module.exports = Department;
