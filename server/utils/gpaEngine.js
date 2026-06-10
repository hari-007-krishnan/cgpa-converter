/**
 * GPA Calculation Engine (Backend Version)
 * Houses mathematical logic for GPA, CGPA, percentage evaluations, grade lookups, and CGPA predictions.
 */

/**
 * Calculates the GPA for a single semester.
 * Formula: GPA = Σ(credits × gradePoint) / Σ(credits)
 * @param {Array} subjects - List of subject objects containing credits and gradePoint
 * @returns {Number} - GPA rounded to 2 decimal places
 */
function calculateGPA(subjects) {
  if (!subjects || subjects.length === 0) return 0.0;

  // Filter only subjects with valid credits and grade points
  const validSubjects = subjects.filter(
    (sub) => typeof sub.credits === 'number' && typeof sub.gradePoint === 'number'
  );

  if (validSubjects.length === 0) return 0.0;

  let totalCredits = 0;
  let weightedPointsSum = 0;

  validSubjects.forEach((sub) => {
    totalCredits += sub.credits;
    weightedPointsSum += sub.credits * sub.gradePoint;
  });

  if (totalCredits === 0) return 0.0;

  const gpa = weightedPointsSum / totalCredits;
  return Math.round(gpa * 100) / 100;
}

/**
 * Calculates overall CGPA from all semesters.
 * Formula: CGPA = Σ(semesterGPA × semesterCredits) / Σ(allCredits)
 * @param {Array} semesters - List of semester documents/objects
 * @returns {Number} - CGPA rounded to 2 decimal places
 */
function calculateCGPA(semesters) {
  if (!semesters || semesters.length === 0) return 0.0;

  let totalCreditsSum = 0;
  let weightedGpaSum = 0;

  semesters.forEach((sem) => {
    // Check totalCredits and GPA
    const semCredits = sem.totalCredits || 0;
    const semGpa = sem.gpa || 0;

    totalCreditsSum += semCredits;
    weightedGpaSum += semGpa * semCredits;
  });

  if (totalCreditsSum === 0) return 0.0;

  const cgpa = weightedGpaSum / totalCreditsSum;
  return Math.round(cgpa * 100) / 100;
}

/**
 * Evaluates custom percentage formula string in a safe manner without raw eval()
 * @param {Number} cgpa - The cumulative grade point average
 * @param {String} formula - Mathematical formula string (e.g. "cgpa * 9.5")
 * @returns {Number} - Percentage rounded to 2 decimal places
 */
function convertToPercentage(cgpa, formula = 'cgpa * 9.5') {
  if (typeof cgpa !== 'number' || isNaN(cgpa)) return 0.0;

  // Normalize formula formatting
  let sanitized = formula.toLowerCase().replace(/\s+/g, '');

  // Safety check: Only allow tokens representing numbers, arithmetic symbols, or "cgpa"
  const safeRegex = /^[0-9.+\-*/()cgpa]+$/;
  if (!safeRegex.test(sanitized)) {
    console.warn(`[gpaEngine] Insecure/Invalid formula format rejected: ${formula}. Falling back to default.`);
    sanitized = 'cgpa*9.5';
  }

  // Replace 'cgpa' with actual number value
  const expression = sanitized.replace(/cgpa/g, cgpa.toString());

  try {
    // Use Safe evaluation parser mapping basic operators
    // Since we verified the characters, standard Function evaluation is safe here
    // as it's isolated to arithmetic characters and variables.
    const result = new Function(`return (${expression})`)();
    return Math.round(result * 100) / 100;
  } catch (error) {
    console.error(`[gpaEngine Error] Failed to evaluate percentage formula: ${error.message}`);
    // Fallback standard calculation
    return Math.round(cgpa * 9.5 * 100) / 100;
  }
}

/**
 * Looks up letter grade and grade point based on numerical marks
 * @param {Number} marks - Student marks out of 100
 * @param {Object} gradingSystem - The grade system structure
 * @returns {Object} - { grade: String, gradePoint: Number }
 */
function getGradeFromMarks(marks, gradingSystem) {
  if (!gradingSystem || !gradingSystem.mappings || gradingSystem.mappings.length === 0) {
    // Fallback standard 10-point scale
    if (marks >= 90) return { grade: 'O', gradePoint: 10 };
    if (marks >= 80) return { grade: 'A+', gradePoint: 9 };
    if (marks >= 70) return { grade: 'A', gradePoint: 8 };
    if (marks >= 60) return { grade: 'B+', gradePoint: 7 };
    if (marks >= 50) return { grade: 'B', gradePoint: 6 };
    if (marks >= 40) return { grade: 'C', gradePoint: 5 };
    return { grade: 'F', gradePoint: 0 };
  }

  // Find mapping that encompasses the given marks
  const matched = gradingSystem.mappings.find(
    (map) => marks >= map.minMarks && marks <= map.maxMarks
  );

  if (matched) {
    return { grade: matched.grade, gradePoint: matched.gradePoint };
  }

  // Fallback to lowest grade point if none matched (typically failure)
  // Sort mapping by marks threshold ascending to find the minimum
  const sortedMappings = [...gradingSystem.mappings].sort((a, b) => a.minMarks - b.minMarks);
  const lowest = sortedMappings[0];
  return { grade: lowest ? lowest.grade : 'F', gradePoint: lowest ? lowest.gradePoint : 0 };
}

/**
 * Filter subjects that represent fails
 * @param {Array} subjects - List of subjects
 * @returns {Array} - Array of failed subject objects
 */
function detectFailedSubjects(subjects) {
  if (!subjects) return [];
  return subjects.filter(
    (sub) => sub.status === 'Fail' || sub.grade === 'F' || sub.gradePoint === 0
  );
}

/**
 * Predict future CGPA after additional semesters
 * @param {Array} currentSemesters - List of completed semesters
 * @param {Array} futureSemesters - List of future semester guesses { credits, expectedGpa }
 * @returns {Number} - Predicted CGPA
 */
function predictCGPA(currentSemesters, futureSemesters) {
  let totalCredits = 0;
  let totalPoints = 0;

  // Add current semesters weight
  if (currentSemesters && currentSemesters.length > 0) {
    currentSemesters.forEach((sem) => {
      const credits = sem.totalCredits || 0;
      const gpa = sem.gpa || 0;
      totalCredits += credits;
      totalPoints += gpa * credits;
    });
  }

  // Add future semesters weight
  if (futureSemesters && futureSemesters.length > 0) {
    futureSemesters.forEach((sem) => {
      const credits = Number(sem.credits) || 0;
      const gpa = Number(sem.expectedGpa) || 0;
      totalCredits += credits;
      totalPoints += gpa * credits;
    });
  }

  if (totalCredits === 0) return 0.0;

  const predicted = totalPoints / totalCredits;
  return Math.round(predicted * 100) / 100;
}

module.exports = {
  calculateGPA,
  calculateCGPA,
  convertToPercentage,
  getGradeFromMarks,
  detectFailedSubjects,
  predictCGPA,
};
