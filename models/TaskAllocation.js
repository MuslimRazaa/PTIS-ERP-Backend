const pool = require('../db');

class TaskAllocation {
  // Create task_allocations table if it doesn't exist
  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS task_allocations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        employee_id INT NOT NULL,
        course_id INT NOT NULL,
        assigned_date DATE NOT NULL,
        deadline DATE NOT NULL,
        progress INT DEFAULT 0,
        status VARCHAR(20) DEFAULT 'In Progress',
        completed_hours DECIMAL(10, 2) DEFAULT 0,
        total_hours DECIMAL(10, 2) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
        FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
        UNIQUE KEY unique_employee_course (employee_id, course_id)
      )
    `;
    try {
      await pool.query(query);
      console.log('Task allocations table ready');
    } catch (error) {
      console.error('Error creating task_allocations table:', error);
      throw error;
    }
  }

  // Assign a course to an employee
  static async create(taskData) {
    const {
      employee_id,
      course_id,
      assigned_date,
      deadline,
      total_hours
    } = taskData;

    const query = `
      INSERT INTO task_allocations (
        employee_id,
        course_id,
        assigned_date,
        deadline,
        total_hours
      ) VALUES (?, ?, ?, ?, ?)
    `;

    try {
      const [result] = await pool.query(query, [
        employee_id,
        course_id,
        assigned_date,
        deadline,
        total_hours
      ]);

      return { id: result.insertId, ...taskData };
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        throw new Error('This course is already assigned to this employee');
      }
      console.error('Error creating task allocation:', error);
      throw error;
    }
  }

  // Get all task allocations with employee and course details
  static async getAll() {
    try {
      const [rows] = await pool.query(`
        SELECT 
          ta.id,
          ta.employee_id,
          ta.course_id,
          ta.assigned_date,
          ta.deadline,
          ta.progress,
          ta.status,
          ta.completed_hours,
          ta.total_hours,
          ta.created_at,
          ta.updated_at,
          e.full_name as employee_name,
          e.employee_id as employee_code,
          e.department,
          c.course_title,
          c.credit_hours,
          c.course_category
        FROM task_allocations ta
        INNER JOIN employees e ON ta.employee_id = e.id
        INNER JOIN courses c ON ta.course_id = c.id
        ORDER BY ta.created_at DESC
      `);
      return rows;
    } catch (error) {
      console.error('Error fetching task allocations:', error);
      throw error;
    }
  }

  // Get task allocation by ID
  static async getById(id) {
    try {
      const [rows] = await pool.query(`
        SELECT 
          ta.*,
          e.full_name as employee_name,
          e.employee_id as employee_code,
          c.course_title,
          c.credit_hours
        FROM task_allocations ta
        INNER JOIN employees e ON ta.employee_id = e.id
        INNER JOIN courses c ON ta.course_id = c.id
        WHERE ta.id = ?
      `, [id]);
      return rows[0];
    } catch (error) {
      console.error('Error fetching task allocation:', error);
      throw error;
    }
  }

  // Get task allocations by employee ID
  static async getByEmployeeId(employeeId) {
    try {
      const [rows] = await pool.query(`
        SELECT 
          ta.*,
          c.course_title,
          c.course_thumbnail,
          c.credit_hours,
          c.course_category
        FROM task_allocations ta
        INNER JOIN courses c ON ta.course_id = c.id
        WHERE ta.employee_id = ?
        ORDER BY ta.deadline ASC
      `, [employeeId]);
      return rows;
    } catch (error) {
      console.error('Error fetching employee task allocations:', error);
      throw error;
    }
  }

  // Update task allocation progress
  static async updateProgress(id, progressData) {
    const { progress, completed_hours, status } = progressData;
    
    try {
      const [result] = await pool.query(`
        UPDATE task_allocations 
        SET progress = ?, completed_hours = ?, status = ?
        WHERE id = ?
      `, [progress, completed_hours, status, id]);

      if (result.affectedRows === 0) {
        return null;
      }
      return true;
    } catch (error) {
      console.error('Error updating task allocation progress:', error);
      throw error;
    }
  }

  // Update task allocation
  static async update(id, taskData) {
    const allowedFields = ['deadline', 'progress', 'status', 'completed_hours'];
    const updates = [];
    const values = [];

    for (const field of allowedFields) {
      if (taskData[field] !== undefined) {
        updates.push(`${field} = ?`);
        values.push(taskData[field]);
      }
    }

    if (updates.length === 0) {
      return null;
    }

    values.push(id);

    try {
      const [result] = await pool.query(
        `UPDATE task_allocations SET ${updates.join(', ')} WHERE id = ?`,
        values
      );

      if (result.affectedRows === 0) {
        return null;
      }
      return true;
    } catch (error) {
      console.error('Error updating task allocation:', error);
      throw error;
    }
  }

  // Delete task allocation
  static async delete(id) {
    try {
      const [result] = await pool.query(
        'DELETE FROM task_allocations WHERE id = ?',
        [id]
      );

      if (result.affectedRows === 0) {
        return null;
      }
      return true;
    } catch (error) {
      console.error('Error deleting task allocation:', error);
      throw error;
    }
  }

  // Update overdue tasks
  static async updateOverdueTasks() {
    try {
      const [result] = await pool.query(`
        UPDATE task_allocations 
        SET status = 'Overdue'
        WHERE deadline < CURDATE() 
        AND status != 'Completed'
      `);
      return result.affectedRows;
    } catch (error) {
      console.error('Error updating overdue tasks:', error);
      throw error;
    }
  }
}

module.exports = TaskAllocation;
