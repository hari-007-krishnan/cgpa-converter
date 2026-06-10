/**
 * User Database Model
 * Represents students and administrators. Includes password pre-save hashing and compare functions.
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide a name'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Please provide an email address'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        'Please add a valid email address',
      ],
    },
    password: {
      type: String,
      required: [true, 'Please provide a password'],
      minlength: [6, 'Password must be at least 6 characters long'],
      select: true, // Selected for authentication checks
    },
    registerNumber: {
      type: String,
      required: [true, 'Please provide a registration number'],
      unique: true,
      trim: true,
    },
    role: {
      type: String,
      enum: ['student', 'admin'],
      default: 'student',
    },
    department: {
      type: String,
      default: '',
    },
    batch: {
      type: String,
      default: '', // e.g., "2021-2025"
    },
    profilePic: {
      type: String,
      default: '', // URL or path to uploaded picture
    },
    cgpa: {
      type: Number,
      default: 0.0, // Precomputed overall CGPA
    },
    totalCredits: {
      type: Number,
      default: 0, // Precomputed sum of credits
    },
  },
  {
    timestamps: true,
  }
);

// Encrypt password using bcrypt before saving User
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (err) {
    next(err);
  }
});

// Compare entered password with hashed password in database
UserSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', UserSchema);
