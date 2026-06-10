/**
 * Express Application Entry Point
 * Configures global middlewares, connects to MongoDB, mounts routing endpoints,
 * auto-seeds default grading systems on boot, and runs the listener.
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

// Route Imports
const authRoutes = require('./routes/authRoutes');
const resultRoutes = require('./routes/resultRoutes');
const ocrRoutes = require('./routes/ocrRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const adminRoutes = require('./routes/adminRoutes');

// Model Seed Requirement
const GradeSystem = require('./models/GradeSystem');

// Express App Initialization
const app = express();

// Establish Database Connection
connectDB();

// Global Middleware Config
app.use(cors({
  origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173', // Vite standard dev port
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve Static Upload Folders
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health Check Endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'healthy', timestamp: new Date() });
});

// Mount Application Routes
app.use('/api/auth', authRoutes);
app.use('/api/results', resultRoutes);
app.use('/api/ocr', ocrRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/admin', adminRoutes);

// Database Seeding: Initialize Standard Grade System Mapping if empty
const seedDefaultGradeScale = async () => {
  try {
    const scaleCount = await GradeSystem.countDocuments({});
    if (scaleCount === 0) {
      console.log('[Database Seed] No grade scale configurations found. Creating 10-Point default scale...');
      await GradeSystem.create({
        name: '10-Point Standard Scale',
        isDefault: true,
        percentageFormula: 'cgpa * 9.5',
        mappings: [
          { grade: 'O', minMarks: 90, maxMarks: 100, gradePoint: 10 },
          { grade: 'A+', minMarks: 80, maxMarks: 89, gradePoint: 9 },
          { grade: 'A', minMarks: 70, maxMarks: 79, gradePoint: 8 },
          { grade: 'B+', minMarks: 60, maxMarks: 69, gradePoint: 7 },
          { grade: 'B', minMarks: 50, maxMarks: 59, gradePoint: 6 },
          { grade: 'C', minMarks: 40, maxMarks: 49, gradePoint: 5 },
          { grade: 'F', minMarks: 0, maxMarks: 39, gradePoint: 0 },
        ],
      });
      console.log('[Database Seed] Grade scale seeded successfully.');
    }
  } catch (error) {
    console.error(`[Database Seed Error] Grade scale seeding failed: ${error.message}`);
  }
};
seedDefaultGradeScale();

// Global Error Handler Middleware
app.use(errorHandler);

// Run the Express Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`[Server] Connection established in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});
