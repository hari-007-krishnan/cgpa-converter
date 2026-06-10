/**
 * Admin Controller
 * Manages students indexing, system statistics aggregations, and grade scales custom configurations.
 */

const User = require('../models/User');
const Semester = require('../models/Semester');
const ResultImage = require('../models/ResultImage');
const GradeSystem = require('../models/GradeSystem');

/**
 * @desc    Get all students
 * @route   GET /api/admin/users
 * @access  Private/Admin
 */
const getAllUsers = async (req, res, next) => {
  try {
    const students = await User.find({ role: 'student' })
      .select('-password')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: students.length,
      users: students,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get all grading systems
 * @route   GET /api/admin/grade-systems
 * @access  Private/Admin
 */
const getGradeSystems = async (req, res, next) => {
  try {
    const scales = await GradeSystem.find().sort({ isDefault: -1, name: 1 });
    res.status(200).json({
      success: true,
      gradeSystems: scales,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Create new grading system
 * @route   POST /api/admin/grade-systems
 * @access  Private/Admin
 */
const createGradeSystem = async (req, res, next) => {
  try {
    const { name, isDefault, mappings, percentageFormula } = req.body;

    if (isDefault) {
      // Unset previous defaults
      await GradeSystem.updateMany({}, { isDefault: false });
    }

    const scale = await GradeSystem.create({
      name,
      isDefault: !!isDefault,
      mappings,
      percentageFormula: percentageFormula || 'cgpa * 9.5',
      createdBy: req.user._id,
    });

    res.status(201).json({
      success: true,
      gradeSystem: scale,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Update grading system
 * @route   PUT /api/admin/grade-systems/:id
 * @access  Private/Admin
 */
const updateGradeSystem = async (req, res, next) => {
  try {
    const { name, isDefault, mappings, percentageFormula } = req.body;
    const systemId = req.params.id;

    const scale = await GradeSystem.findById(systemId);
    if (!scale) {
      return res.status(404).json({ success: false, message: 'Grade system not found' });
    }

    if (isDefault) {
      // Unset previous defaults
      await GradeSystem.updateMany({ _id: { $ne: systemId } }, { isDefault: false });
      scale.isDefault = true;
    } else {
      scale.isDefault = false;
    }

    if (name) scale.name = name;
    if (mappings) scale.mappings = mappings;
    if (percentageFormula) scale.percentageFormula = percentageFormula;

    await scale.save();

    res.status(200).json({
      success: true,
      gradeSystem: scale,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Delete grading system
 * @route   DELETE /api/admin/grade-systems/:id
 * @access  Private/Admin
 */
const deleteGradeSystem = async (req, res, next) => {
  try {
    const systemId = req.params.id;

    const scale = await GradeSystem.findById(systemId);
    if (!scale) {
      return res.status(404).json({ success: false, message: 'Grade system not found' });
    }

    if (scale.isDefault) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete default grade scale. Set another scale as default first.',
      });
    }

    await GradeSystem.findByIdAndDelete(systemId);

    res.status(200).json({
      success: true,
      message: 'Grading scale deleted successfully',
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get aggregate platform statistics
 * @route   GET /api/admin/stats
 * @access  Private/Admin
 */
const getAdminStats = async (req, res, next) => {
  try {
    const totalStudents = await User.countDocuments({ role: 'student' });
    const totalUploads = await ResultImage.countDocuments();
    const semestersCreated = await Semester.countDocuments();

    // Average CGPA aggregate
    const cgpaAgg = await User.aggregate([
      { $match: { role: 'student', cgpa: { $gt: 0 } } },
      { $group: { _id: null, avgCgpa: { $avg: '$cgpa' } } },
    ]);
    const averageCgpa = cgpaAgg.length > 0 ? Math.round(cgpaAgg[0].avgCgpa * 100) / 100 : 0.0;

    // Students by department
    const deptAgg = await User.aggregate([
      { $match: { role: 'student' } },
      { $group: { _id: '$department', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);
    const departmentStats = deptAgg.map((dept) => ({
      department: dept._id || 'Not Specified',
      count: dept.count,
    }));

    res.status(200).json({
      success: true,
      stats: {
        totalStudents,
        totalUploads,
        semestersCreated,
        averageCgpa,
        departmentStats,
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllUsers,
  getGradeSystems,
  createGradeSystem,
  updateGradeSystem,
  deleteGradeSystem,
  getAdminStats,
};
