/**
 * Results and Semesters Routing Configurations
 * Mounts file upload arrays and handles semester CRUD configurations.
 */

const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');
const {
  uploadResult,
  getSemesters,
  createSemester,
  updateSemester,
  deleteSemester,
} = require('../controllers/resultController');

const router = express.Router();

// Upload up to 10 transcript images/PDFs
router.post('/upload', protect, upload.array('files', 10), uploadResult);

// Semester CRUD operations
router.get('/semesters', protect, getSemesters);
router.post('/semester', protect, createSemester);
router.put('/semester/:id', protect, updateSemester);
router.delete('/semester/:id', protect, deleteSemester);

module.exports = router;
