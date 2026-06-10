/**
 * Result Controller
 * Manages transcript file uploads, semester records CRUD, and overall user CGPA synchronization.
 */

const ResultImage = require('../models/ResultImage');
const Semester = require('../models/Semester');
const User = require('../models/User');
const { calculateGPA, calculateCGPA } = require('../utils/gpaEngine');

// Import Tesseract processing if needed for auto-OCR trigger
const ocrController = require('./ocrController');

/**
 * Recalculates and updates overall CGPA & totalCredits for a student
 * @param {String} userId - ID of the student
 */
const syncUserAcademicSummary = async (userId) => {
  // Retrieve all semesters for the user
  const semesters = await Semester.find({ userId });
  
  let totalCredits = 0;
  let earnedCredits = 0;
  
  semesters.forEach(sem => {
    totalCredits += sem.totalCredits || 0;
    earnedCredits += sem.earnedCredits || 0;
  });

  const overallCgpa = calculateCGPA(semesters);

  // Update student document
  await User.findByIdAndUpdate(userId, {
    cgpa: overallCgpa,
    totalCredits: totalCredits, // Or earned credits based on policy; standard is total registered or earned
  });
};

/**
 * @desc    Upload transcripts and trigger OCR automatically
 * @route   POST /api/results/upload
 * @access  Private (Multer)
 */
const uploadResult = async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: 'No files uploaded' });
    }

    const imageRecords = [];
    const imageIds = [];
    const extractedData = [];

    for (const file of req.files) {
      // Save metadata to ResultImage
      const resultImg = await ResultImage.create({
        userId: req.user._id,
        filename: file.filename,
        originalName: file.originalname,
        mimetype: file.mimetype,
        path: file.path,
        size: file.size,
        ocrStatus: 'pending',
      });

      imageRecords.push(resultImg);
      imageIds.push(resultImg._id);

      // Auto-trigger OCR processing in the background (or synchronously for the response)
      try {
        console.log(`[OCR AutoTrigger] Processing image: ${resultImg._id}`);
        
        // Call local OCR process method directly
        const ocrResult = await ocrController.processOCRDirect(resultImg._id, file.path);
        
        extractedData.push({
          imageId: resultImg._id,
          filename: file.originalname,
          status: 'completed',
          subjects: ocrResult.extractedSubjects,
          rawText: ocrResult.rawText,
        });
      } catch (ocrError) {
        console.error(`[OCR AutoTrigger Error] Failed for image ${resultImg._id}: ${ocrError.message}`);
        extractedData.push({
          imageId: resultImg._id,
          filename: file.originalname,
          status: 'failed',
          subjects: [],
          error: ocrError.message,
        });
      }
    }

    res.status(200).json({
      success: true,
      message: 'Files uploaded and OCR triggered successfully.',
      imageIds,
      extractedData,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get all semesters for current user
 * @route   GET /api/results/semesters
 * @access  Private
 */
const getSemesters = async (req, res, next) => {
  try {
    const semesters = await Semester.find({ userId: req.user._id }).sort({ semesterNumber: 1 });
    res.status(200).json({
      success: true,
      semesters,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Create new semester record
 * @route   POST /api/results/semester
 * @access  Private
 */
const createSemester = async (req, res, next) => {
  try {
    const { semesterNumber, semesterName, academicYear, subjects, resultImageId } = req.body;

    // Check if semester number already exists for user
    const semesterExists = await Semester.findOne({ userId: req.user._id, semesterNumber });
    if (semesterExists) {
      return res.status(400).json({
        success: false,
        message: `Semester ${semesterNumber} record already exists. Use update instead.`,
      });
    }

    // Calculate Semester GPA & Credits
    const computedGpa = calculateGPA(subjects);
    
    let totalCredits = 0;
    let earnedCredits = 0;
    
    subjects.forEach((sub) => {
      totalCredits += sub.credits;
      if (sub.status === 'Pass' && sub.grade !== 'F' && sub.gradePoint > 0) {
        earnedCredits += sub.credits;
      }
    });

    const semester = await Semester.create({
      userId: req.user._id,
      semesterNumber,
      semesterName: semesterName || `Semester ${semesterNumber}`,
      academicYear,
      subjects,
      gpa: computedGpa,
      totalCredits,
      earnedCredits,
      resultImageId: resultImageId || null,
    });

    // Update Overall Student CGPA
    await syncUserAcademicSummary(req.user._id);

    res.status(201).json({
      success: true,
      semester,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Update semester details & subjects
 * @route   PUT /api/results/semester/:id
 * @access  Private
 */
const updateSemester = async (req, res, next) => {
  try {
    const { subjects, semesterName, academicYear } = req.body;
    const semesterId = req.params.id;

    const semester = await Semester.findOne({ _id: semesterId, userId: req.user._id });
    if (!semester) {
      return res.status(404).json({ success: false, message: 'Semester record not found' });
    }

    if (semesterName) semester.semesterName = semesterName;
    if (academicYear) semester.academicYear = academicYear;

    if (subjects) {
      semester.subjects = subjects;
      
      // Recalculate GPA & Credits
      const computedGpa = calculateGPA(subjects);
      let totalCredits = 0;
      let earnedCredits = 0;
      
      subjects.forEach((sub) => {
        totalCredits += sub.credits;
        if (sub.status === 'Pass' && sub.grade !== 'F' && sub.gradePoint > 0) {
          earnedCredits += sub.credits;
        }
      });

      semester.gpa = computedGpa;
      semester.totalCredits = totalCredits;
      semester.earnedCredits = earnedCredits;
    }

    await semester.save();

    // Recompute User overall metrics
    await syncUserAcademicSummary(req.user._id);

    res.status(200).json({
      success: true,
      semester,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Delete semester record
 * @route   DELETE /api/results/semester/:id
 * @access  Private
 */
const deleteSemester = async (req, res, next) => {
  try {
    const semesterId = req.params.id;

    const semester = await Semester.findOneAndDelete({ _id: semesterId, userId: req.user._id });
    if (!semester) {
      return res.status(404).json({ success: false, message: 'Semester record not found' });
    }

    // Recompute User overall metrics
    await syncUserAcademicSummary(req.user._id);

    res.status(200).json({
      success: true,
      message: 'Semester deleted successfully and CGPA recalculated',
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  uploadResult,
  getSemesters,
  createSemester,
  updateSemester,
  deleteSemester,
  syncUserAcademicSummary,
};
