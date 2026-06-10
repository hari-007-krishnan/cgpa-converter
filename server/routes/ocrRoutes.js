/**
 * OCR Routing Configurations
 * Exposes manual processing endpoints for OCR trigger commands.
 */

const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { processOCR } = require('../controllers/ocrController');

const router = express.Router();

router.post('/process', protect, processOCR);

module.exports = router;
