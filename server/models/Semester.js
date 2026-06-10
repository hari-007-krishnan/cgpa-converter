/**
 * Semester Database Model
 * Represents a student's semester report containing subject grades, marks, credits, and GPAs.
 */

const mongoose = require('mongoose');

const SubjectSchema = new mongoose.Schema({
  subjectCode: {
    type: String,
    required: [true, 'Subject code is required'],
    trim: true,
  },
  subjectName: {
    type: String,
    required: [true, 'Subject name is required'],
    trim: true,
  },
  credits: {
    type: Number,
    required: [true, 'Subject credits are required'],
    min: [0, 'Credits cannot be negative'],
  },
  grade: {
    type: String,
    required: [true, 'Subject grade is required'],
    trim: true,
  },
  gradePoint: {
    type: Number,
    required: [true, 'Grade point is required'],
    min: [0, 'Grade points must be non-negative'],
  },
  marks: {
    type: Number,
    required: [true, 'Marks are required'],
    min: [0, 'Marks must be non-negative'],
  },
  maxMarks: {
    type: Number,
    default: 100,
  },
  status: {
    type: String,
    enum: ['Pass', 'Fail', 'Absent'],
    default: 'Pass',
  },
});

const SemesterSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    semesterNumber: {
      type: Number,
      required: true,
      min: [1, 'Semester must be 1 or greater'],
      max: [8, 'Semester must be 8 or less'],
    },
    semesterName: {
      type: String,
      required: true,
    },
    academicYear: {
      type: String,
      default: '', // e.g., "2021-2022"
    },
    subjects: [SubjectSchema],
    gpa: {
      type: Number,
      required: true,
      default: 0.0,
    },
    totalCredits: {
      type: Number,
      required: true,
      default: 0,
    },
    earnedCredits: {
      type: Number,
      required: true,
      default: 0,
    },
    resultImageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ResultImage',
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual for formatted SGPA display
SemesterSchema.virtual('sgpaDisplay').get(function () {
  return this.gpa ? this.gpa.toFixed(2) : '0.00';
});

module.exports = mongoose.model('Semester', SemesterSchema);
