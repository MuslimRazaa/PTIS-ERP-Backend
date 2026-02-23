const express = require('express');
const router = express.Router();
const Employee = require('../models/Employee');

// Get all employees
router.get('/', async (req, res) => {
  try {
    const employees = await Employee.getAll();
    res.json(employees);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get employee permissions by email (specific route before /:id)
router.get('/permissions/email/:email', async (req, res) => {
  try {
    const permissions = await Employee.getPermissionsByEmail(req.params.email);
    
    if (!permissions) {
      return res.status(404).json({ error: 'Employee not found' });
    }
    
    res.json(permissions);
  } catch (err) {
    console.error('Error fetching permissions:', err);
    res.status(500).json({ error: err.message });
  }
});

// Update employee permissions (specific route before /:id)
router.put('/:id/permissions', async (req, res) => {
  try {
    const { lms_access, portal_access, cvs_access, reports_access } = req.body;
    
    const permissions = {
      lms_access: lms_access ? 1 : 0,
      portal_access: portal_access ? 1 : 0,
      cvs_access: cvs_access ? 1 : 0,
      reports_access: reports_access ? 1 : 0
    };
    
    const updated = await Employee.updatePermissions(req.params.id, permissions);
    
    if (!updated) {
      return res.status(404).json({ error: 'Employee not found' });
    }
    
    res.json({ 
      message: 'Permissions updated successfully',
      permissions 
    });
  } catch (err) {
    console.error('Error updating permissions:', err);
    res.status(500).json({ error: err.message });
  }
});

// Get employee by ID
router.get('/:id', async (req, res) => {
  try {
    const employee = await Employee.getById(req.params.id);
    if (!employee) {
      return res.status(404).json({ error: 'Employee not found' });
    }
    res.json(employee);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add a new employee
router.post('/', async (req, res) => {
  try {
    // Validate required fields
    const requiredFields = [
      'employee_id',
      'full_name',
      'password',
      'department',
      'location'
    ];

    const missingFields = requiredFields.filter(field => !req.body[field]);
    
    if (missingFields.length > 0) {
      return res.status(400).json({
        error: 'Missing required fields',
        missingFields
      });
    }

    // Check if employee_id already exists
    const existingEmployee = await Employee.getByEmployeeId(req.body.employee_id);
    if (existingEmployee) {
      return res.status(400).json({
        error: 'Employee ID already exists'
      });
    }

    // Prepare employee data
    const employeeData = {
      employee_id: req.body.employee_id,
      full_name: req.body.full_name,
      email: req.body.email || null,
      password: req.body.password,
      department: req.body.department,
      location: req.body.location
    };

    // Create employee in database
    const newEmployee = await Employee.create(employeeData);

    res.status(201).json({
      message: 'Employee created successfully',
      employee: newEmployee
    });

  } catch (err) {
    console.error('Error creating employee:', err);
    res.status(500).json({ error: err.message });
  }
});

// Update employee
router.put('/:id', async (req, res) => {
  try {
    const employeeData = { ...req.body };

    // If employee_id is being updated, check if it already exists
    if (employeeData.employee_id) {
      const existingEmployee = await Employee.getByEmployeeId(employeeData.employee_id);
      if (existingEmployee && existingEmployee.id != req.params.id) {
        return res.status(400).json({
          error: 'Employee ID already exists'
        });
      }
    }

    const updated = await Employee.update(req.params.id, employeeData);

    if (!updated) {
      return res.status(404).json({ error: 'Employee not found' });
    }

    res.json({ message: 'Employee updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete employee
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Employee.delete(req.params.id);
    
    if (!deleted) {
      return res.status(404).json({ error: 'Employee not found' });
    }

    res.json({ message: 'Employee deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Login endpoint
router.post('/login', async (req, res) => {
  try {
    const { employee_id, password } = req.body;

    if (!employee_id || !password) {
      return res.status(400).json({
        error: 'Employee ID and password are required'
      });
    }

    const employee = await Employee.verifyCredentials(employee_id, password);

    if (!employee) {
      return res.status(401).json({
        error: 'Invalid credentials'
      });
    }

    res.json({
      message: 'Login successful',
      employee
    });

  } catch (err) {
    console.error('Error during login:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
