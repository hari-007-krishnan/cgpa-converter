/**
 * Admin Routing Configuration
 * Exposes user lookups, system stats, and grading system config parameters.
 */

const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { admin } = require('../middleware/adminMiddleware');
const {
  getAllUsers,
  getGradeSystems,
  createGradeSystem,
  updateGradeSystem,
  deleteGradeSystem,
  getAdminStats,
} = require('../controllers/adminController');

const router = express.Router();

// Apply protect + admin filters globally on this router
router.use(protect);
router.use(admin);

router.get('/users', getAllUsers);
router.get('/stats', getAdminStats);

// Grade Systems Custom mappings CRUD
router.get('/grade-systems', getGradeSystems);
router.post('/grade-systems', createGradeSystem);
router.put('/grade-systems/:id', updateGradeSystem);
router.delete('/grade-systems/:id', deleteGradeSystem);

module.exports = router;
