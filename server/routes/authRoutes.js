/**
 * Auth Routing Configuration
 * Maps auth paths to controller handlers and runs input schema validators.
 */

const express = require('express');
const { body } = require('express-validator');
const { register, login, getProfile, updateProfile } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Register Validation Schema
const registerValidator = [
  body('name').notEmpty().withMessage('Name is required').trim(),
  body('email').isEmail().withMessage('Please enter a valid email address').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
  body('registerNumber').notEmpty().withMessage('Registration number is required').trim(),
];

// Login Validation Schema
const loginValidator = [
  body('email').isEmail().withMessage('Please enter a valid email address').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
];

router.post('/register', registerValidator, register);
router.post('/login', loginValidator, login);
router.get('/me', protect, getProfile);
router.put('/profile', protect, updateProfile);

module.exports = router;
