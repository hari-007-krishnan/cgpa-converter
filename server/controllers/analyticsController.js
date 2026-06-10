/**
 * Analytics Controller
 * Compiles visual statistics, aggregates charts metadata, and generates AI academic assessments.
 */

const Semester = require('../models/Semester');
const User = require('../models/User');
const GradeSystem = require('../models/GradeSystem');
const { convertToPercentage } = require('../utils/gpaEngine');
const { generateAcademicInsights } = require('../utils/aiInsights');

/**
 * Helper to fetch percentage conversion formula
 * @returns {String} - Safe formula string
 */
const getActiveFormula = async () => {
  const system = await GradeSystem.findOne({ isDefault: true });
  return system ? system.percentageFormula : 'cgpa * 9.5';
};

/**
 * @desc    Get student overall academic stats summary
 * @route   GET /api/analytics/summary
 * @access  Private
 */
const getSummary = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // Load user and semesters
    const user = await User.findById(userId);
    const semesters = await Semester.find({ userId }).sort({ semesterNumber: 1 });

    const totalCredits = user.totalCredits || 0;
    const cgpa = user.cgpa || 0.0;
    
    // Convert to percentage
    const formula = await getActiveFormula();
    const percentage = convertToPercentage(cgpa, formula);

    const semesterGPAs = semesters.map((sem) => ({
      id: sem._id,
      semesterNumber: sem.semesterNumber,
      semesterName: sem.semesterName,
      gpa: sem.gpa,
      totalCredits: sem.totalCredits,
    }));

    // Calculate pass/fail counts
    let passCount = 0;
    let failCount = 0;

    semesters.forEach((sem) => {
      sem.subjects.forEach((sub) => {
        if (sub.status === 'Pass') {
          passCount++;
        } else if (sub.status === 'Fail') {
          failCount++;
        }
      });
    });

    res.status(200).json({
      success: true,
      summary: {
        cgpa,
        percentage,
        totalCredits,
        semesterGPAs,
        passCount,
        failCount,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get AI generated study insights and recommendations
 * @route   GET /api/analytics/insights
 * @access  Private
 */
const getInsights = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const user = await User.findById(userId);
    const semesters = await Semester.find({ userId });

    const insights = generateAcademicInsights(semesters, user);

    res.status(200).json({
      success: true,
      insights,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get aggregate data configured for charting engines
 * @route   GET /api/analytics/charts
 * @access  Private
 */
const getCharts = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const semesters = await Semester.find({ userId }).sort({ semesterNumber: 1 });

    // 1. GPA Trend Chart
    const gpaTrend = semesters.map((sem) => ({
      semesterNumber: sem.semesterNumber,
      semesterName: sem.semesterName,
      gpa: sem.gpa,
    }));

    // 2. Grade Distribution Chart
    const gradeCounts = {};
    // Seed default grades to avoid empty charts
    ['O', 'A+', 'A', 'B+', 'B', 'C', 'F'].forEach((g) => {
      gradeCounts[g] = 0;
    });

    semesters.forEach((sem) => {
      sem.subjects.forEach((sub) => {
        const g = sub.grade.toUpperCase();
        if (gradeCounts[g] !== undefined) {
          gradeCounts[g]++;
        } else {
          gradeCounts[g] = 1;
        }
      });
    });

    const gradeDistribution = Object.keys(gradeCounts).map((grade) => ({
      grade,
      count: gradeCounts[grade],
    }));

    // 3. Credit Distribution Chart
    let earnedCredits = 0;
    let failedCredits = 0;

    semesters.forEach((sem) => {
      sem.subjects.forEach((sub) => {
        if (sub.status === 'Pass' && sub.grade !== 'F' && sub.gradePoint > 0) {
          earnedCredits += sub.credits;
        } else if (sub.status === 'Fail' || sub.grade === 'F' || sub.gradePoint === 0) {
          failedCredits += sub.credits;
        }
      });
    });

    const creditDist = [
      { name: 'Earned Credits', value: earnedCredits },
      { name: 'Failed Credits', value: failedCredits },
    ];

    res.status(200).json({
      success: true,
      charts: {
        gpaTrend,
        gradeDistribution,
        creditDist,
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getSummary,
  getInsights,
  getCharts,
};
