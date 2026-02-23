const express = require('express');
const router = express.Router();
const TaskAllocation = require('../models/TaskAllocation');
const Course = require('../models/Course');
const Employee = require('../models/Employee');

// Get all task allocations
router.get('/', async (req, res) => {
  try {
    // Update overdue tasks first
    await TaskAllocation.updateOverdueTasks();
    
    const tasks = await TaskAllocation.getAll();
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get task allocation by ID
router.get('/:id', async (req, res) => {
  try {
    const task = await TaskAllocation.getById(req.params.id);
    if (!task) {
      return res.status(404).json({ error: 'Task allocation not found' });
    }
    res.json(task);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get task allocations by employee ID
router.get('/employee/:employeeId', async (req, res) => {
  try {
    const tasks = await TaskAllocation.getByEmployeeId(req.params.employeeId);
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Assign a course to an employee
router.post('/', async (req, res) => {
  try {
    const { employee_id, course_id, deadline } = req.body;

    // Validate required fields
    if (!employee_id || !course_id || !deadline) {
      return res.status(400).json({
        error: 'Missing required fields: employee_id, course_id, deadline'
      });
    }

    // Verify employee exists
    const employee = await Employee.getById(employee_id);
    if (!employee) {
      return res.status(404).json({ error: 'Employee not found' });
    }

    // Verify course exists and get credit hours
    const course = await Course.getById(course_id);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    // Prepare task data
    const taskData = {
      employee_id,
      course_id,
      assigned_date: new Date().toISOString().split('T')[0],
      deadline,
      total_hours: course.credit_hours
    };

    const newTask = await TaskAllocation.create(taskData);

    res.status(201).json({
      message: 'Course assigned successfully',
      task: newTask
    });

  } catch (err) {
    if (err.message === 'This course is already assigned to this employee') {
      return res.status(400).json({ error: err.message });
    }
    console.error('Error assigning course:', err);
    res.status(500).json({ error: err.message });
  }
});

// Update task allocation progress
router.patch('/:id/progress', async (req, res) => {
  try {
    const { progress, completed_hours } = req.body;

    if (progress === undefined || completed_hours === undefined) {
      return res.status(400).json({
        error: 'Missing required fields: progress, completed_hours'
      });
    }

    // Determine status based on progress
    let status = 'In Progress';
    if (progress >= 100) {
      status = 'Completed';
    }

    const updated = await TaskAllocation.updateProgress(req.params.id, {
      progress,
      completed_hours,
      status
    });

    if (!updated) {
      return res.status(404).json({ error: 'Task allocation not found' });
    }

    res.json({ message: 'Progress updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update task allocation
router.put('/:id', async (req, res) => {
  try {
    const updated = await TaskAllocation.update(req.params.id, req.body);

    if (!updated) {
      return res.status(404).json({ error: 'Task allocation not found' });
    }

    res.json({ message: 'Task allocation updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete task allocation
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await TaskAllocation.delete(req.params.id);
    
    if (!deleted) {
      return res.status(404).json({ error: 'Task allocation not found' });
    }

    res.json({ message: 'Task allocation deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
