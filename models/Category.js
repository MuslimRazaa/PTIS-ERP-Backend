const pool = require('../db');

class Category {
  // Create categories table if it doesn't exist
  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS categories (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `;
    try {
      await pool.query(query);
      console.log('Categories table ready');
    } catch (error) {
      console.error('Error creating categories table:', error);
      throw error;
    }
  }

  // Add a new category
  static async create(categoryData) {
    const { name, description } = categoryData;

    const query = `
      INSERT INTO categories (name, description) 
      VALUES (?, ?)
    `;

    try {
      const [result] = await pool.query(query, [name, description || null]);
      return { id: result.insertId, ...categoryData };
    } catch (error) {
      console.error('Error creating category:', error);
      throw error;
    }
  }

  // Get all categories with course count
  static async getAll() {
    try {
      const [rows] = await pool.query(`
        SELECT c.*, COUNT(co.id) as courses
        FROM categories c
        LEFT JOIN courses co ON c.name = co.course_category
        GROUP BY c.id
        ORDER BY c.name ASC
      `);
      return rows;
    } catch (error) {
      console.error('Error fetching categories:', error);
      throw error;
    }
  }

  // Get category by ID with course count
  static async getById(id) {
    try {
      const [rows] = await pool.query(`
        SELECT c.*, COUNT(co.id) as courses
        FROM categories c
        LEFT JOIN courses co ON c.name = co.course_category
        WHERE c.id = ?
        GROUP BY c.id
      `, [id]);
      
      return rows.length > 0 ? rows[0] : null;
    } catch (error) {
      console.error('Error fetching category:', error);
      throw error;
    }
  }

  // Update category
  static async update(id, categoryData) {
    const fields = [];
    const values = [];

    Object.keys(categoryData).forEach(key => {
      if (categoryData[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(categoryData[key]);
      }
    });

    if (fields.length === 0) {
      throw new Error('No fields to update');
    }

    values.push(id);
    const query = `UPDATE categories SET ${fields.join(', ')} WHERE id = ?`;

    try {
      const [result] = await pool.query(query, values);
      return result.affectedRows > 0;
    } catch (error) {
      console.error('Error updating category:', error);
      throw error;
    }
  }

  // Delete category
  static async delete(id) {
    try {
      const [result] = await pool.query('DELETE FROM categories WHERE id = ?', [id]);
      return result.affectedRows > 0;
    } catch (error) {
      console.error('Error deleting category:', error);
      throw error;
    }
  }
}

module.exports = Category;
