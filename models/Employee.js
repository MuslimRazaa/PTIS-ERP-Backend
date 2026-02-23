const pool = require('../db');
const bcrypt = require('bcrypt');

class Employee {
  // Create employees table if it doesn't exist
  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS employees (
        id INT AUTO_INCREMENT PRIMARY KEY,
        employee_id VARCHAR(50) UNIQUE NOT NULL,
        full_name VARCHAR(255) NOT NULL,
        email VARCHAR(255),
        password VARCHAR(255) NOT NULL,
        department VARCHAR(100) NOT NULL,
        location VARCHAR(255) NOT NULL,
        status VARCHAR(20) DEFAULT 'Active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `;
    try {
      await pool.query(query);
      console.log('Employees table ready');
    } catch (error) {
      console.error('Error creating employees table:', error);
      throw error;
    }
  }

  // Add a new employee
  static async create(employeeData) {
    const {
      employee_id,
      full_name,
      email,
      password,
      department,
      location,
      status
    } = employeeData;

    try {
      // Hash password before storing
      const hashedPassword = await bcrypt.hash(password, 10);

      const query = `
        INSERT INTO employees (
          employee_id, 
          full_name, 
          email, 
          password, 
          department, 
          location,
          status
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `;

      const [result] = await pool.query(query, [
        employee_id,
        full_name,
        email || null,
        hashedPassword,
        department,
        location,
        status || 'Active'
      ]);

      return {
        id: result.insertId,
        employee_id,
        full_name,
        email,
        department,
        location
      };
    } catch (error) {
      console.error('Error creating employee:', error);
      throw error;
    }
  }

  // Get all employees
  static async getAll() {
    try {
      const [rows] = await pool.query(`
        SELECT id, employee_id, full_name, email, department, location, status,
               lms_access, portal_access, cvs_access, reports_access,
               created_at, updated_at 
        FROM employees 
        ORDER BY created_at DESC
      `);
      return rows;
    } catch (error) {
      console.error('Error fetching employees:', error);
      throw error;
    }
  }

  // Get employee by ID
  static async getById(id) {
    try {
      const [rows] = await pool.query(
        `SELECT id, employee_id, full_name, email, department, location, status,
                lms_access, portal_access, cvs_access, reports_access,
                created_at, updated_at 
         FROM employees WHERE id = ?`,
        [id]
      );
      return rows.length > 0 ? rows[0] : null;
    } catch (error) {
      console.error('Error fetching employee:', error);
      throw error;
    }
  }

  // Get employee by employee_id
  static async getByEmployeeId(employee_id) {
    try {
      const [rows] = await pool.query(
        `SELECT id, employee_id, full_name, email, department, location, status,
                lms_access, portal_access, cvs_access, reports_access,
                created_at, updated_at 
         FROM employees WHERE employee_id = ?`,
        [employee_id]
      );
      return rows.length > 0 ? rows[0] : null;
    } catch (error) {
      console.error('Error fetching employee:', error);
      throw error;
    }
  }

  // Update employee
  static async update(id, employeeData) {
    const fields = [];
    const values = [];

    Object.keys(employeeData).forEach(key => {
      if (employeeData[key] !== undefined && key !== 'password') {
        fields.push(`${key} = ?`);
        values.push(employeeData[key]);
      }
    });

    // Handle password separately if provided
    if (employeeData.password) {
      const hashedPassword = await bcrypt.hash(employeeData.password, 10);
      fields.push('password = ?');
      values.push(hashedPassword);
    }

    if (fields.length === 0) {
      throw new Error('No fields to update');
    }

    values.push(id);
    const query = `UPDATE employees SET ${fields.join(', ')} WHERE id = ?`;

    try {
      const [result] = await pool.query(query, values);
      return result.affectedRows > 0;
    } catch (error) {
      console.error('Error updating employee:', error);
      throw error;
    }
  }

  // Delete employee
  static async delete(id) {
    try {
      const [result] = await pool.query('DELETE FROM employees WHERE id = ?', [id]);
      return result.affectedRows > 0;
    } catch (error) {
      console.error('Error deleting employee:', error);
      throw error;
    }
  }

  // Verify employee credentials (for login)
  static async verifyCredentials(employee_id, password) {
    try {
      const [rows] = await pool.query('SELECT * FROM employees WHERE employee_id = ?', [employee_id]);
      
      if (rows.length === 0) {
        return null;
      }

      const employee = rows[0];
      const isValid = await bcrypt.compare(password, employee.password);

      if (!isValid) {
        return null;
      }

      // Return employee data without password
      return {
        id: employee.id,
        employee_id: employee.employee_id,
        full_name: employee.full_name,
        email: employee.email,
        department: employee.department,
        location: employee.location
      };
    } catch (error) {
      console.error('Error verifying credentials:', error);
      throw error;
    }
  }

  // Update employee permissions
  static async updatePermissions(id, permissions) {
    try {
      const { lms_access, portal_access, cvs_access, reports_access } = permissions;
      
      const query = `
        UPDATE employees 
        SET lms_access = ?, portal_access = ?, cvs_access = ?, reports_access = ?
        WHERE id = ?
      `;
      
      const [result] = await pool.query(query, [
        lms_access ? 1 : 0,
        portal_access ? 1 : 0,
        cvs_access ? 1 : 0,
        reports_access ? 1 : 0,
        id
      ]);
      
      return result.affectedRows > 0;
    } catch (error) {
      console.error('Error updating permissions:', error);
      throw error;
    }
  }

  // Get employee permissions by email
  static async getPermissionsByEmail(email) {
    try {
      const [rows] = await pool.query(
        'SELECT lms_access, portal_access, cvs_access, reports_access FROM employees WHERE email = ?',
        [email]
      );
      
      if (rows.length === 0) {
        return null;
      }
      
      return {
        lms: rows[0].lms_access === 1,
        portal: rows[0].portal_access === 1,
        cvs: rows[0].cvs_access === 1,
        reports: rows[0].reports_access === 1
      };
    } catch (error) {
      console.error('Error fetching permissions:', error);
      throw error;
    }
  }
}

module.exports = Employee;
