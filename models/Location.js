const pool = require('../db');

class Location {
  // Create locations table if it doesn't exist
  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS locations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `;
    try {
      await pool.query(query);
      console.log('Locations table ready');
    } catch (error) {
      console.error('Error creating locations table:', error);
      throw error;
    }
  }

  // Add a new location
  static async create(locationData) {
    const { name } = locationData;

    const query = `INSERT INTO locations (name) VALUES (?)`;

    try {
      const [result] = await pool.query(query, [name]);
      return { id: result.insertId, name };
    } catch (error) {
      console.error('Error creating location:', error);
      throw error;
    }
  }

  // Get all locations
  static async getAll() {
    try {
      const [rows] = await pool.query('SELECT * FROM locations ORDER BY name ASC');
      return rows;
    } catch (error) {
      console.error('Error fetching locations:', error);
      throw error;
    }
  }

  // Get location by ID
  static async getById(id) {
    try {
      const [rows] = await pool.query('SELECT * FROM locations WHERE id = ?', [id]);
      return rows.length > 0 ? rows[0] : null;
    } catch (error) {
      console.error('Error fetching location:', error);
      throw error;
    }
  }

  // Update location
  static async update(id, locationData) {
    const { name } = locationData;
    const query = `UPDATE locations SET name = ? WHERE id = ?`;

    try {
      const [result] = await pool.query(query, [name, id]);
      return result.affectedRows > 0;
    } catch (error) {
      console.error('Error updating location:', error);
      throw error;
    }
  }

  // Delete location
  static async delete(id) {
    try {
      const [result] = await pool.query('DELETE FROM locations WHERE id = ?', [id]);
      return result.affectedRows > 0;
    } catch (error) {
      console.error('Error deleting location:', error);
      throw error;
    }
  }
}

module.exports = Location;
