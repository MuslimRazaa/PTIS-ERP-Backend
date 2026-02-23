const pool = require('../db');

class Question {
  // Create questions table if it doesn't exist
  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS questions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        standard_id INT NOT NULL,
        prompt TEXT NOT NULL,
        option_a VARCHAR(500) NOT NULL,
        option_b VARCHAR(500) NOT NULL,
        option_c VARCHAR(500),
        option_d VARCHAR(500),
        option_e VARCHAR(500),
        option_f VARCHAR(500),
        correct_answer VARCHAR(10) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (standard_id) REFERENCES standards(id) ON DELETE CASCADE
      )
    `;
    try {
      await pool.query(query);
      console.log('Questions table ready');
    } catch (error) {
      console.error('Error creating questions table:', error);
      throw error;
    }
  }

  // Add a new question
  static async create(questionData) {
    const {
      standard_id,
      prompt,
      option_a,
      option_b,
      option_c,
      option_d,
      option_e,
      option_f,
      correct_answer
    } = questionData;

    const query = `
      INSERT INTO questions (
        standard_id,
        prompt,
        option_a,
        option_b,
        option_c,
        option_d,
        option_e,
        option_f,
        correct_answer
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    try {
      const [result] = await pool.query(query, [
        standard_id,
        prompt,
        option_a,
        option_b,
        option_c || null,
        option_d || null,
        option_e || null,
        option_f || null,
        correct_answer
      ]);

      return { id: result.insertId, ...questionData };
    } catch (error) {
      console.error('Error creating question:', error);
      throw error;
    }
  }

  // Bulk insert questions
  static async bulkCreate(questionsArray) {
    if (!questionsArray || questionsArray.length === 0) {
      return { success: 0, failed: 0 };
    }

    const query = `
      INSERT INTO questions (
        standard_id,
        prompt,
        option_a,
        option_b,
        option_c,
        option_d,
        option_e,
        option_f,
        correct_answer
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    let successCount = 0;
    let failedCount = 0;
    const errors = [];

    for (const questionData of questionsArray) {
      try {
        await pool.query(query, [
          questionData.standard_id,
          questionData.prompt,
          questionData.option_a,
          questionData.option_b,
          questionData.option_c || null,
          questionData.option_d || null,
          questionData.option_e || null,
          questionData.option_f || null,
          questionData.correct_answer
        ]);
        successCount++;
      } catch (error) {
        failedCount++;
        errors.push({
          question: questionData.prompt?.substring(0, 50),
          error: error.message
        });
      }
    }

    return { successCount, failedCount, errors };
  }

  // Get all questions
  static async getAll() {
    try {
      const [rows] = await pool.query(`
        SELECT 
          q.*,
          s.standard_name,
          s.short_name as standard_short_name
        FROM questions q
        INNER JOIN standards s ON q.standard_id = s.id
        ORDER BY q.created_at DESC
      `);
      return rows;
    } catch (error) {
      console.error('Error fetching questions:', error);
      throw error;
    }
  }

  // Get question by ID
  static async getById(id) {
    try {
      const [rows] = await pool.query(`
        SELECT 
          q.*,
          s.standard_name,
          s.short_name as standard_short_name
        FROM questions q
        INNER JOIN standards s ON q.standard_id = s.id
        WHERE q.id = ?
      `, [id]);
      return rows[0];
    } catch (error) {
      console.error('Error fetching question:', error);
      throw error;
    }
  }

  // Get questions by standard ID
  static async getByStandardId(standardId) {
    try {
      const [rows] = await pool.query(`
        SELECT 
          q.*,
          s.standard_name,
          s.short_name as standard_short_name
        FROM questions q
        INNER JOIN standards s ON q.standard_id = s.id
        WHERE q.standard_id = ?
        ORDER BY q.created_at DESC
      `, [standardId]);
      return rows;
    } catch (error) {
      console.error('Error fetching questions by standard:', error);
      throw error;
    }
  }

  // Get recent questions (last N questions)
  static async getRecent(limit = 10) {
    try {
      const [rows] = await pool.query(`
        SELECT 
          q.*,
          s.standard_name,
          s.short_name as standard_short_name
        FROM questions q
        INNER JOIN standards s ON q.standard_id = s.id
        ORDER BY q.created_at DESC
        LIMIT ?
      `, [limit]);
      return rows;
    } catch (error) {
      console.error('Error fetching recent questions:', error);
      throw error;
    }
  }

  // Update question
  static async update(id, questionData) {
    const allowedFields = [
      'standard_id',
      'prompt',
      'option_a',
      'option_b',
      'option_c',
      'option_d',
      'option_e',
      'option_f',
      'correct_answer'
    ];
    
    const updates = [];
    const values = [];

    for (const field of allowedFields) {
      if (questionData[field] !== undefined) {
        updates.push(`${field} = ?`);
        values.push(questionData[field]);
      }
    }

    if (updates.length === 0) {
      return null;
    }

    values.push(id);

    try {
      const [result] = await pool.query(
        `UPDATE questions SET ${updates.join(', ')} WHERE id = ?`,
        values
      );

      if (result.affectedRows === 0) {
        return null;
      }
      return true;
    } catch (error) {
      console.error('Error updating question:', error);
      throw error;
    }
  }

  // Delete question
  static async delete(id) {
    try {
      const [result] = await pool.query(
        'DELETE FROM questions WHERE id = ?',
        [id]
      );

      if (result.affectedRows === 0) {
        return null;
      }
      return true;
    } catch (error) {
      console.error('Error deleting question:', error);
      throw error;
    }
  }

  // Delete all questions by standard ID
  static async deleteByStandardId(standardId) {
    try {
      const [result] = await pool.query(
        'DELETE FROM questions WHERE standard_id = ?',
        [standardId]
      );
      return result.affectedRows;
    } catch (error) {
      console.error('Error deleting questions by standard:', error);
      throw error;
    }
  }

  // Get question count by standard
  static async getCountByStandard() {
    try {
      const [rows] = await pool.query(`
        SELECT 
          s.id,
          s.standard_name,
          s.short_name,
          COUNT(q.id) as question_count
        FROM standards s
        LEFT JOIN questions q ON s.id = q.standard_id
        GROUP BY s.id, s.standard_name, s.short_name
        ORDER BY s.standard_name
      `);
      return rows;
    } catch (error) {
      console.error('Error fetching question count by standard:', error);
      throw error;
    }
  }
}

module.exports = Question;
