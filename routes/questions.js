const express = require('express');
const router = express.Router();
const multer = require('multer');
const xlsx = require('xlsx');
const Question = require('../models/Question');
const Standard = require('../models/Standard');

// Configure multer for Excel file upload
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    const allowedMimes = [
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only Excel files (.xls, .xlsx) are allowed'), false);
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  }
});

// Get all questions
router.get('/', async (req, res) => {
  try {
    const questions = await Question.getAll();
    res.json(questions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get question by ID
router.get('/:id', async (req, res) => {
  try {
    const question = await Question.getById(req.params.id);
    if (!question) {
      return res.status(404).json({ error: 'Question not found' });
    }
    res.json(question);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get questions by standard ID
router.get('/standard/:standardId', async (req, res) => {
  try {
    const questions = await Question.getByStandardId(req.params.standardId);
    res.json(questions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get recent questions
router.get('/filter/recent', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const questions = await Question.getRecent(limit);
    res.json(questions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get question count by standard
router.get('/stats/count-by-standard', async (req, res) => {
  try {
    const stats = await Question.getCountByStandard();
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add a new question
router.post('/', async (req, res) => {
  try {
    const {
      standard_id,
      prompt,
      options,
      correct_answer
    } = req.body;

    // Validate required fields
    if (!standard_id || !prompt || !options || !correct_answer) {
      return res.status(400).json({
        error: 'Missing required fields: standard_id, prompt, options, correct_answer'
      });
    }

    // Validate options array
    if (!Array.isArray(options) || options.length < 2 || options.length > 6) {
      return res.status(400).json({
        error: 'Options must be an array with 2-6 items'
      });
    }

    // Verify standard exists
    const standard = await Standard.getById(standard_id);
    if (!standard) {
      return res.status(404).json({ error: 'Standard not found' });
    }

    // Prepare question data with labeled options
    const questionData = {
      standard_id,
      prompt,
      option_a: options[0] || null,
      option_b: options[1] || null,
      option_c: options[2] || null,
      option_d: options[3] || null,
      option_e: options[4] || null,
      option_f: options[5] || null,
      correct_answer: correct_answer.toUpperCase()
    };

    const newQuestion = await Question.create(questionData);

    res.status(201).json({
      message: 'Question created successfully',
      question: newQuestion
    });

  } catch (err) {
    console.error('Error creating question:', err);
    res.status(500).json({ error: err.message });
  }
});

// Bulk import questions from Excel
router.post('/bulk-import', upload.single('excel_file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Parse Excel file
    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const rawData = xlsx.utils.sheet_to_json(worksheet);

    if (rawData.length === 0) {
      return res.status(400).json({ error: 'Excel file is empty' });
    }

    // Clean column names by trimming spaces and normalize them
    const data = rawData.map(row => {
      const cleanedRow = {};
      Object.keys(row).forEach(key => {
        const cleanKey = key.trim();
        const value = row[key] ? row[key].toString().trim() : '';
        cleanedRow[cleanKey] = value;
      });
      return cleanedRow;
    });

    // Get all standards to map names to IDs
    const standards = await Standard.getAll();
    const standardMap = {};
    
    standards.forEach(std => {
      standardMap[std.standard_name.toLowerCase()] = std.id;
      standardMap[std.short_name.toLowerCase()] = std.id;
    });

    // Process and validate each row
    const questionsToImport = [];
    const errors = [];

    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      const rowNumber = i + 2; // Excel row number (1-indexed + header)

      try {
        // Get column values (already trimmed during data cleaning)
        const question = row.Questions || row.Question || '';
        const optA = row.Opt_A || row['Option A'] || row.OptionA || '';
        const optB = row.Opt_B || row['Option B'] || row.OptionB || '';
        const optC = row.Opt_C || row['Option C'] || row.OptionC || '';
        const optD = row.Opt_D || row['Option D'] || row.OptionD || '';
        const optE = row.Opt_E || row['Option E'] || row.OptionE || '';
        const optF = row.Opt_F || row['Option F'] || row.OptionF || '';
        const answer = row.Answer || '';
        const standardName = row.Standards || row.Standard || '';

        // Debug logging
        console.log(`Row ${rowNumber} - Available columns:`, Object.keys(row));
        console.log(`Row ${rowNumber} - Parsed values:`, {
          question: question ? 'Found' : 'MISSING',
          optA: optA ? 'Found' : 'MISSING',
          optB: optB ? 'Found' : 'MISSING',
          answer: answer ? 'Found' : 'MISSING',
          standardName: standardName ? 'Found' : 'MISSING'
        });

        // Validate required fields with specific missing field details
        const missingFields = [];
        if (!question) missingFields.push('Question');
        if (!optA) missingFields.push('Opt_A');
        if (!optB) missingFields.push('Opt_B');
        if (!answer) missingFields.push('Answer');
        if (!standardName) missingFields.push('Standards');

        if (missingFields.length > 0) {
          errors.push({
            row: rowNumber,
            error: `Missing fields: ${missingFields.join(', ')}. Available columns: ${Object.keys(row).join(', ')}`
          });
          continue;
        }

        // Find standard ID (case-insensitive)
        const standardKey = standardName.toLowerCase();
        const standardId = standardMap[standardKey];

        if (!standardId) {
          errors.push({
            row: rowNumber,
            error: `Standard "${standardName}" not found in database`
          });
          continue;
        }

        // Normalize answer (A, B, C, D, E, F)
        const normalizedAnswer = answer.toUpperCase();
        if (!/^[A-F]$/.test(normalizedAnswer)) {
          errors.push({
            row: rowNumber,
            error: `Invalid answer format: "${answer}". Must be A, B, C, D, E, or F`
          });
          continue;
        }

        // Create question object (values already trimmed)
        questionsToImport.push({
          standard_id: standardId,
          prompt: question,
          option_a: optA,
          option_b: optB,
          option_c: optC || null,
          option_d: optD || null,
          option_e: optE || null,
          option_f: optF || null,
          correct_answer: normalizedAnswer
        });

      } catch (error) {
        errors.push({
          row: rowNumber,
          error: error.message
        });
      }
    }

    // Import valid questions
    const result = await Question.bulkCreate(questionsToImport);

    res.json({
      message: 'Bulk import completed',
      total_rows: data.length,
      processed: questionsToImport.length,
      successful: result.successCount,
      failed: result.failedCount + errors.length,
      validation_errors: errors,
      import_errors: result.errors
    });

  } catch (err) {
    console.error('Error during bulk import:', err);
    res.status(500).json({ error: err.message });
  }
});

// Update question
router.put('/:id', async (req, res) => {
  try {
    const { options, correct_answer, ...otherFields } = req.body;

    // Prepare update data
    const updateData = { ...otherFields };

    // Handle options array if provided
    if (options && Array.isArray(options)) {
      updateData.option_a = options[0] || null;
      updateData.option_b = options[1] || null;
      updateData.option_c = options[2] || null;
      updateData.option_d = options[3] || null;
      updateData.option_e = options[4] || null;
      updateData.option_f = options[5] || null;
    }

    if (correct_answer) {
      updateData.correct_answer = correct_answer.toUpperCase();
    }

    const updated = await Question.update(req.params.id, updateData);

    if (!updated) {
      return res.status(404).json({ error: 'Question not found' });
    }

    res.json({ message: 'Question updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete question
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Question.delete(req.params.id);
    
    if (!deleted) {
      return res.status(404).json({ error: 'Question not found' });
    }

    res.json({ message: 'Question deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
