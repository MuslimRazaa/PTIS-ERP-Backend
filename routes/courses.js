const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Course = require('../models/Course');
const { convertPptToPdf } = require('../utils/pptToPdf');

// Create uploads directory if it doesn't exist
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let subDir = 'others';
    
    if (file.fieldname === 'course_thumbnail') {
      subDir = 'thumbnails';
    } else if (file.fieldname === 'primary_ppt') {
      subDir = 'ppts';
    } else if (file.fieldname === 'course_videos') {
      subDir = 'videos';
    }
    
    const dir = path.join(uploadDir, subDir);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  if (file.fieldname === 'course_thumbnail') {
    // Accept images only
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Course thumbnail must be an image file'), false);
    }
  } else if (file.fieldname === 'primary_ppt') {
    // Accept PowerPoint files
    const allowedMimes = [
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    ];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Primary PPT must be a PowerPoint file (.ppt or .pptx)'), false);
    }
  } else if (file.fieldname === 'course_videos') {
    // Accept video files
    if (file.mimetype.startsWith('video/')) {
      cb(null, true);
    } else {
      cb(new Error('Course videos must be video files'), false);
    }
  } else {
    cb(null, true);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 500 * 1024 * 1024 // 500MB limit
  }
});

// Get all courses
router.get('/', async (req, res) => {
  try {
    const courses = await Course.getAll();
    res.json(courses);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get course by ID
router.get('/:id', async (req, res) => {
  try {
    const course = await Course.getById(req.params.id);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }
    res.json(course);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add a new course with file uploads
router.post('/', upload.fields([
  { name: 'course_thumbnail', maxCount: 1 },
  { name: 'primary_ppt', maxCount: 1 },
  { name: 'course_videos', maxCount: 10 }
]), async (req, res) => {
  try {
    // Validate required fields
    const requiredFields = [
      'course_title',
      'credit_hours',
      'course_category',
      'standard_id',
      'course_description'
    ];

    const missingFields = requiredFields.filter(field => !req.body[field]);
    
    if (missingFields.length > 0) {
      return res.status(400).json({
        error: 'Missing required fields',
        missingFields
      });
    }

    // Check if course thumbnail is uploaded (required)
    if (!req.files || !req.files.course_thumbnail) {
      return res.status(400).json({
        error: 'Course thumbnail is required'
      });
    }

    // Prepare course data
    const courseData = {
      course_title: req.body.course_title,
      course_thumbnail: `/uploads/thumbnails/${req.files.course_thumbnail[0].filename}`,
      credit_hours: parseInt(req.body.credit_hours),
      duration_weeks: req.body.duration_weeks ? parseInt(req.body.duration_weeks) : null,
      course_owner: req.body.course_owner || null,
      course_category: req.body.course_category,
      standard_id: parseInt(req.body.standard_id),
      prerequisites: req.body.prerequisites || null,
      course_description: req.body.course_description,
      primary_ppt: req.files.primary_ppt 
        ? `/uploads/ppts/${req.files.primary_ppt[0].filename}` 
        : null,
      course_videos: req.files.course_videos 
        ? req.files.course_videos.map(video => `/uploads/videos/${video.filename}`)
        : [],
      is_published: req.body.is_published === 'true' || req.body.is_published === true
    };

    // Convert PPT to PDF if PPT was uploaded
    if (req.files.primary_ppt) {
      try {
        const pptFullPath = path.join(__dirname, '..', courseData.primary_ppt);
        const pdfPath = await convertPptToPdf(pptFullPath);
        courseData.pdf_path = `/${pdfPath}`;
        console.log('PPT converted to PDF successfully:', pdfPath);
      } catch (conversionError) {
        console.error('PPT to PDF conversion failed:', conversionError);
        // Continue without PDF - don't fail the course creation
      }
    }

    // Create course in database
    const newCourse = await Course.create(courseData);

    res.status(201).json({
      message: 'Course created successfully',
      course: newCourse
    });

  } catch (err) {
    console.error('Error creating course:', err);
    res.status(500).json({ error: err.message });
  }
});

// Update course
router.put('/:id', upload.fields([
  { name: 'course_thumbnail', maxCount: 1 },
  { name: 'primary_ppt', maxCount: 1 },
  { name: 'course_videos', maxCount: 10 }
]), async (req, res) => {
  try {
    const courseData = { ...req.body };

    // Handle file uploads if provided
    if (req.files) {
      if (req.files.course_thumbnail) {
        courseData.course_thumbnail = `/uploads/thumbnails/${req.files.course_thumbnail[0].filename}`;
      }
      if (req.files.primary_ppt) {
        courseData.primary_ppt = `/uploads/ppts/${req.files.primary_ppt[0].filename}`;
        
        // Convert PPT to PDF
        try {
          const pptFullPath = path.join(__dirname, '..', courseData.primary_ppt);
          const pdfPath = await convertPptToPdf(pptFullPath);
          courseData.pdf_path = `/${pdfPath}`;
          console.log('PPT converted to PDF successfully:', pdfPath);
        } catch (conversionError) {
          console.error('PPT to PDF conversion failed:', conversionError);
          // Continue without PDF - don't fail the update
        }
      }
      if (req.files.course_videos) {
        courseData.course_videos = req.files.course_videos.map(
          video => `/uploads/videos/${video.filename}`
        );
      }
    }

    // Convert numeric fields
    if (courseData.credit_hours) {
      courseData.credit_hours = parseInt(courseData.credit_hours);
    }
    if (courseData.duration_weeks) {
      courseData.duration_weeks = parseInt(courseData.duration_weeks);
    }
    if (courseData.is_published !== undefined) {
      courseData.is_published = courseData.is_published === 'true' || courseData.is_published === true;
    }

    const updated = await Course.update(req.params.id, courseData);

    if (!updated) {
      return res.status(404).json({ error: 'Course not found' });
    }

    res.json({ message: 'Course updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete course
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Course.delete(req.params.id);
    
    if (!deleted) {
      return res.status(404).json({ error: 'Course not found' });
    }

    res.json({ message: 'Course deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
