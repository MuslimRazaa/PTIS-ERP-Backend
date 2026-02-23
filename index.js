const express = require('express');
const dotenv = require('dotenv');
const path = require('path');
const cors = require('cors');
const pool = require('./db');
const coursesRouter = require('./routes/courses');
const usersRouter = require('./routes/users');
const employeesRouter = require('./routes/employees');
const standardsRouter = require('./routes/standards');
const categoriesRouter = require('./routes/categories');
const departmentsRouter = require('./routes/departments');
const locationsRouter = require('./routes/locations');
const taskAllocationsRouter = require('./routes/taskAllocations');
const questionsRouter = require('./routes/questions');
const Course = require('./models/Course');
const Employee = require('./models/Employee');
const Standard = require('./models/Standard');
const Category = require('./models/Category');
const Department = require('./models/Department');
const Location = require('./models/Location');
const TaskAllocation = require('./models/TaskAllocation');
const Question = require('./models/Question');

// Import migration function
const addNegativeMarkingColumn = require('./migrate-add-negative-marking');

dotenv.config();

const app = express();

// Enable CORS
app.use(cors());

app.use(express.json());

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/courses', coursesRouter);
app.use('/api/users', usersRouter);
app.use('/api/employees', employeesRouter);
app.use('/api/standards', standardsRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/departments', departmentsRouter);
app.use('/api/locations', locationsRouter);
app.use('/api/task-allocations', taskAllocationsRouter);
app.use('/api/questions', questionsRouter);

app.get('/', (req, res) => {
  res.send('Ptis Backend Running');
});

// Initialize database tables
async function initializeDatabase() {
  try {
    console.log('Starting database initialization...');
    // Run migration first
    await addNegativeMarkingColumn();
    console.log('Migration complete');
    
    await Course.createTable();
    await Employee.createTable();
    await Standard.createTable();
    await Category.createTable();
    await Department.createTable();
    await Location.createTable();
    await TaskAllocation.createTable();
    await Question.createTable();
    console.log('All tables initialized successfully');
    return true;
  } catch (err) {
    console.error('Database initialization error:', err);
    throw err;
  }
}

// Start server only after database initialization
initializeDatabase().then(() => {
  console.log('Database initialization complete, starting server...');
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}).catch(err => {
  console.error('Failed to initialize database:', err);
  process.exit(1);
});
