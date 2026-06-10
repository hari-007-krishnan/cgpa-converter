/**
 * Analytics Routing Configurations
 * Connects statistics queries, Recharts datasets, and AI recommendations to routes.
 */

const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { getSummary, getInsights, getCharts } = require('../controllers/analyticsController');

const router = express.Router();

router.get('/summary', protect, getSummary);
router.get('/insights', protect, getInsights);
router.get('/charts', protect, getCharts);

module.exports = router;
