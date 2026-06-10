/**
 * ResultImage Database Model
 * Records file upload details, current status of OCR process, raw output text, and structured data extraction.
 */

const mongoose = require('mongoose');

const ResultImageSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    filename: {
      type: String,
      required: true,
    },
    originalName: {
      type: String,
      required: true,
    },
    mimetype: {
      type: String,
      required: true,
    },
    path: {
      type: String,
      required: true,
    },
    size: {
      type: Number,
      required: true,
    },
    ocrStatus: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending',
    },
    ocrRawText: {
      type: String,
      default: '',
    },
    extractedData: {
      type: mongoose.Schema.Types.Mixed, // Stored structured JSON mapping parsed subjects
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('ResultImage', ResultImageSchema);
