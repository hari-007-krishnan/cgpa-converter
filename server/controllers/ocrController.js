/**
 * OCR Controller
 * Coordinates Tesseract.js OCR execution for images and pdf-parse for digital PDFs,
 * passing raw text outputs through ocrParser to build structured subjects lists.
 */

const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');
const { createWorker } = require('tesseract.js');
const ResultImage = require('../models/ResultImage');
const { parseTranscriptText } = require('../utils/ocrParser');

/**
 * Helper method to perform OCR or PDF text extraction directly.
 * Can be called by upload endpoints to run synchronous parser operations.
 * @param {String} imageId - Database ID of ResultImage record
 * @param {String} filePath - Absolute path to file on disk
 * @returns {Object} - Parsed results: { extractedSubjects, rawText }
 */
const processOCRDirect = async (imageId, filePath) => {
  const resultImg = await ResultImage.findById(imageId);
  if (!resultImg) {
    throw new Error('Result file metadata not found');
  }

  // Update status to processing
  resultImg.ocrStatus = 'processing';
  await resultImg.save();

  let rawText = '';
  const isPdf = resultImg.mimetype === 'application/pdf';

  try {
    if (isPdf) {
      console.log(`[OCR Controller] PDF detected, parsing text directly with pdf-parse...`);
      const fileBuffer = fs.readFileSync(filePath);
      const data = await pdfParse(fileBuffer);
      rawText = data.text;
    } else {
      console.log(`[OCR Controller] Image detected, launching Tesseract worker...`);
      
      // Initialize Tesseract worker
      const worker = await createWorker('eng');
      
      // Perform OCR
      const { data: { text } } = await worker.recognize(filePath);
      rawText = text;
      
      // Terminate worker to free memory
      await worker.terminate();
    }

    if (!rawText || rawText.trim().length === 0) {
      throw new Error('No legible text could be extracted from this document.');
    }

    // Parse extracted text into structured fields
    const parsedSubjects = parseTranscriptText(rawText);

    // Save outputs to db
    resultImg.ocrStatus = 'completed';
    resultImg.ocrRawText = rawText;
    resultImg.extractedData = parsedSubjects;
    await resultImg.save();

    return {
      extractedSubjects: parsedSubjects,
      rawText,
      confidence: 0.85, // Default OCR confidence score estimate
    };
  } catch (error) {
    resultImg.ocrStatus = 'failed';
    await resultImg.save();
    throw error;
  }
};

/**
 * @desc    Manual trigger to process/reprocess OCR on an uploaded file
 * @route   POST /api/ocr/process
 * @access  Private
 */
const processOCR = async (req, res, next) => {
  try {
    const { imageId } = req.body;

    if (!imageId) {
      return res.status(400).json({ success: false, message: 'Please provide an image ID to process' });
    }

    const resultImg = await ResultImage.findById(imageId);
    if (!resultImg) {
      return res.status(404).json({ success: false, message: 'Result file metadata not found' });
    }

    // Run extraction
    const ocrResult = await processOCRDirect(resultImg._id, resultImg.path);

    res.status(200).json({
      success: true,
      message: 'OCR processed successfully',
      ...ocrResult,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  processOCR,
  processOCRDirect,
};
