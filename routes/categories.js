const express = require('express');
const router = express.Router();
const Category = require('../models/Category');

// Get all categories
router.get('/', async (req, res) => {
  try {
    const categories = await Category.getAll();
    res.json(categories);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get category by ID
router.get('/:id', async (req, res) => {
  try {
    const category = await Category.getById(req.params.id);
    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }
    res.json(category);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add a new category
router.post('/', async (req, res) => {
  try {
    // Validate required fields
    if (!req.body.name || !req.body.name.trim()) {
      return res.status(400).json({
        error: 'Category name is required'
      });
    }

    const categoryData = {
      name: req.body.name.trim(),
      description: req.body.description ? req.body.description.trim() : null
    };

    const newCategory = await Category.create(categoryData);

    res.status(201).json({
      message: 'Category created successfully',
      category: newCategory
    });

  } catch (err) {
    console.error('Error creating category:', err);
    
    // Handle duplicate category name
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'Category name already exists' });
    }
    
    res.status(500).json({ error: err.message });
  }
});

// Update category
router.put('/:id', async (req, res) => {
  try {
    const categoryData = {};

    if (req.body.name) {
      categoryData.name = req.body.name.trim();
    }
    if (req.body.description !== undefined) {
      categoryData.description = req.body.description ? req.body.description.trim() : null;
    }

    if (Object.keys(categoryData).length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    const updated = await Category.update(req.params.id, categoryData);

    if (!updated) {
      return res.status(404).json({ error: 'Category not found' });
    }

    res.json({ message: 'Category updated successfully' });
  } catch (err) {
    // Handle duplicate category name
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'Category name already exists' });
    }
    
    res.status(500).json({ error: err.message });
  }
});

// Delete category
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Category.delete(req.params.id);
    
    if (!deleted) {
      return res.status(404).json({ error: 'Category not found' });
    }

    res.json({ message: 'Category deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
