/**
 * Auth Controller
 * Handles user authentication operations including registration, login, and profile updates.
 */

const { validationResult } = require('express-validator');
const User = require('../models/User');
const generateToken = require('../utils/generateToken');

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = async (req, res, next) => {
  try {
    // Check validation results
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { name, email, password, registerNumber, department, batch } = req.body;

    // Check if user already exists (by email or register number)
    const userEmailExists = await User.findOne({ email });
    if (userEmailExists) {
      return res.status(400).json({ success: false, message: 'Email address already registered' });
    }

    const userRegExists = await User.findOne({ registerNumber });
    if (userRegExists) {
      return res.status(400).json({ success: false, message: 'Registration number already exists' });
    }

    // Determine role: Promote the first registered user to Admin, else Student
    const userCount = await User.countDocuments({});
    const role = userCount === 0 ? 'admin' : 'student';

    // Create User record (password is automatically hashed via Mongoose pre-save)
    const user = await User.create({
      name,
      email,
      password,
      registerNumber,
      department,
      batch,
      role,
    });

    // Generate JWT token
    const token = generateToken(user._id);

    // Filter out password from return object
    const userResponse = {
      _id: user._id,
      name: user.name,
      email: user.email,
      registerNumber: user.registerNumber,
      role: user.role,
      department: user.department,
      batch: user.batch,
      cgpa: user.cgpa,
      totalCredits: user.totalCredits,
    };

    res.status(201).json({
      success: true,
      token,
      user: userResponse,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Authenticate user & get token
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    // Check validation results
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { email, password, role } = req.body;

    // Find User by email
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    // Verify Password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    // Verify Role matches
    if (role && user.role !== role) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Registered account role is "${user.role}" not "${role}".`,
      });
    }

    // Generate JWT token
    const token = generateToken(user._id);

    // Filter out password from return object
    const userResponse = {
      _id: user._id,
      name: user.name,
      email: user.email,
      registerNumber: user.registerNumber,
      role: user.role,
      department: user.department,
      batch: user.batch,
      cgpa: user.cgpa,
      totalCredits: user.totalCredits,
      profilePic: user.profilePic,
    };

    res.status(200).json({
      success: true,
      token,
      user: userResponse,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get current user profile
 * @route   GET /api/auth/me
 * @access  Private
 */
const getProfile = async (req, res, next) => {
  try {
    // req.user is already loaded by authMiddleware
    res.status(200).json({
      success: true,
      user: req.user,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Update user profile details
 * @route   PUT /api/auth/profile
 * @access  Private
 */
const updateProfile = async (req, res, next) => {
  try {
    const { name, department, batch, profilePic, password } = req.body;

    // Load current user
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User profile not found' });
    }

    // Edit strings
    if (name) user.name = name;
    if (department !== undefined) user.department = department;
    if (batch !== undefined) user.batch = batch;
    if (profilePic !== undefined) user.profilePic = profilePic;

    // Check if password change requested
    if (password) {
      if (password.length < 6) {
        return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long' });
      }
      user.password = password; // pre-save pre middleware will hash it
    }

    const updatedUser = await user.save();

    // Remove password details from return object
    const userResponse = {
      _id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      registerNumber: updatedUser.registerNumber,
      role: updatedUser.role,
      department: updatedUser.department,
      batch: updatedUser.batch,
      cgpa: updatedUser.cgpa,
      totalCredits: updatedUser.totalCredits,
      profilePic: updatedUser.profilePic,
    };

    res.status(200).json({
      success: true,
      user: userResponse,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  register,
  login,
  getProfile,
  updateProfile,
};
