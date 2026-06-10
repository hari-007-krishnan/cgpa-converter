/**
 * GradeSystem Database Model
 * Defines custom mappings between letter grades, numerical thresholds, grade points, and percentage conversion formulas.
 */

const mongoose = require('mongoose');

const GradeMappingSchema = new mongoose.Schema({
  grade: {
    type: String,
    required: true,
    trim: true,
  },
  minMarks: {
    type: Number,
    required: true,
    min: 0,
  },
  maxMarks: {
    type: Number,
    required: true,
    min: 0,
  },
  gradePoint: {
    type: Number,
    required: true,
    min: 0,
  },
});

const GradeSystemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide a name for this grading scale'],
      trim: true,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    mappings: [GradeMappingSchema],
    percentageFormula: {
      type: String,
      default: 'cgpa * 9.5', // Default standard conversion formula
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null, // null implies system-default mapping
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('GradeSystem', GradeSystemSchema);
