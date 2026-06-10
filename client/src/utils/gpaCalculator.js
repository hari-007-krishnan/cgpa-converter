/**
 * GPA Calculation Utilities (Frontend Version)
 * Houses mathematical logic for GPA, CGPA, percentage evaluations, grade lookups, and predictions.
 */

export function calculateGPA(subjects) {
  if (!subjects || subjects.length === 0) return 0.0;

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

export function calculateCGPA(semesters) {
  if (!semesters || semesters.length === 0) return 0.0;

  let totalCreditsSum = 0;
  let weightedGpaSum = 0;

  semesters.forEach((sem) => {
    const semCredits = sem.totalCredits || 0;
    const semGpa = sem.gpa || 0;

    totalCreditsSum += semCredits;
    weightedGpaSum += semGpa * semCredits;
  });

  if (totalCreditsSum === 0) return 0.0;

  const cgpa = weightedGpaSum / totalCreditsSum;
  return Math.round(cgpa * 100) / 100;
}

export function convertToPercentage(cgpa, formula = 'cgpa * 9.5') {
  if (typeof cgpa !== 'number' || isNaN(cgpa)) return 0.0;

  let sanitized = formula.toLowerCase().replace(/\s+/g, '');

  const safeRegex = /^[0-9.+\-*/()cgpa]+$/;
  if (!safeRegex.test(sanitized)) {
    sanitized = 'cgpa*9.5';
  }

  const expression = sanitized.replace(/cgpa/g, cgpa.toString());

  try {
    const result = new Function(`return (${expression})`)();
    return Math.round(result * 100) / 100;
  } catch (error) {
    return Math.round(cgpa * 9.5 * 100) / 100;
  }
}

export function getGradeFromMarks(marks, gradingSystem) {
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

  const matched = gradingSystem.mappings.find(
    (map) => marks >= map.minMarks && marks <= map.maxMarks
  );

  if (matched) {
    return { grade: matched.grade, gradePoint: matched.gradePoint };
  }

  const sortedMappings = [...gradingSystem.mappings].sort((a, b) => a.minMarks - b.minMarks);
  const lowest = sortedMappings[0];
  return { grade: lowest ? lowest.grade : 'F', gradePoint: lowest ? lowest.gradePoint : 0 };
}

export function predictCGPA(currentSemesters, futureSemesters) {
  let totalCredits = 0;
  let totalPoints = 0;

  if (currentSemesters && currentSemesters.length > 0) {
    currentSemesters.forEach((sem) => {
      const credits = sem.totalCredits || 0;
      const gpa = sem.gpa || 0;
      totalCredits += credits;
      totalPoints += gpa * credits;
    });
  }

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
