const express = require('express');
const router = express.Router();
const Standard = require('../models/Standard');

// Get all standards
router.get('/', async (req, res) => {
  try {
    const standards = await Standard.getAll();
    res.json(standards);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get standard by ID
router.get('/:id', async (req, res) => {
  try {
    const standard = await Standard.getById(req.params.id);
    if (!standard) {
      return res.status(404).json({ error: 'Standard not found' });
    }
    res.json(standard);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add a new standard
router.post('/', async (req, res) => {
  try {
    // Validate required fields
    const requiredFields = [
      'standard_name',
      'short_name',
      'conducted_questions',
      'passing_criteria',
      'time_limit'
    ];

    const missingFields = requiredFields.filter(field => !req.body[field]);
    
    if (missingFields.length > 0) {
      return res.status(400).json({
        error: 'Missing required fields',
        missingFields
      });
    }

    // Validate numeric fields
    const numericFields = ['conducted_questions', 'passing_criteria', 'time_limit'];
    for (const field of numericFields) {
      const value = parseInt(req.body[field]);
      if (isNaN(value) || value <= 0) {
        return res.status(400).json({
          error: `${field} must be a positive number`
        });
      }
    }

    // Validate passing criteria is between 0-100
    const passingCriteria = parseInt(req.body.passing_criteria);
    if (passingCriteria < 0 || passingCriteria > 100) {
      return res.status(400).json({
        error: 'Passing criteria must be between 0 and 100'
      });
    }

    // Prepare standard data
    const standardData = {
      standard_name: req.body.standard_name,
      short_name: req.body.short_name,
      conducted_questions: parseInt(req.body.conducted_questions),
      passing_criteria: passingCriteria,
      time_limit: parseInt(req.body.time_limit)
    };

    // Create standard in database
    const newStandard = await Standard.create(standardData);

    res.status(201).json({
      message: 'Standard created successfully',
      standard: newStandard
    });

  } catch (err) {
    console.error('Error creating standard:', err);
    res.status(500).json({ error: err.message });
  }
});

// Update standard
router.put('/:id', async (req, res) => {
  try {
    const standardData = { ...req.body };

    // Validate numeric fields if provided
    const numericFields = ['conducted_questions', 'passing_criteria', 'time_limit'];
    for (const field of numericFields) {
      if (standardData[field] !== undefined) {
        const value = parseInt(standardData[field]);
        if (isNaN(value) || value <= 0) {
          return res.status(400).json({
            error: `${field} must be a positive number`
          });
        }
        standardData[field] = value;
      }
    }

    // Validate passing criteria if provided
    if (standardData.passing_criteria !== undefined) {
      if (standardData.passing_criteria < 0 || standardData.passing_criteria > 100) {
        return res.status(400).json({
          error: 'Passing criteria must be between 0 and 100'
        });
      }
    }

    const updated = await Standard.update(req.params.id, standardData);

    if (!updated) {
      return res.status(404).json({ error: 'Standard not found' });
    }

    res.json({ message: 'Standard updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete standard
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Standard.delete(req.params.id);
    
    if (!deleted) {
      return res.status(404).json({ error: 'Standard not found' });
    }

    res.json({ message: 'Standard deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
