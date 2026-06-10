/**
 * AI Academic Insights Generator
 * Analyzes student academic history to identify failures, track GPA progression,
 * predict future CGPAs, highlight weak subjects, and construct personalized study plans.
 */

/**
 * Feature 1: Detect Failed Subjects
 * @param {Array} semesters - Student semesters array
 * @returns {Array} - Failed subjects with semester number/name info
 */
function getFailedSubjects(semesters = []) {
  const failed = [];
  semesters.forEach((sem) => {
    sem.subjects.forEach((sub) => {
      if (sub.status === 'Fail' || sub.grade === 'F' || sub.gradePoint === 0) {
        failed.push({
          semesterNumber: sem.semesterNumber,
          semesterName: sem.semesterName,
          subjectCode: sub.subjectCode,
          subjectName: sub.subjectName,
          credits: sub.credits,
          marks: sub.marks,
          grade: sub.grade,
        });
      }
    });
  });
  return failed;
}

/**
 * Feature 2: Predict Future CGPA Ranges
 * @param {Number} currentCgpa - Student's current cumulative CGPA
 * @param {Number} currentCredits - Student's currently completed total credits
 * @param {Number} remainingSemesters - Number of semesters remaining (e.g., 8 - completed)
 * @param {Number} avgCreditsPerSem - Average credits per semester (default 22)
 * @returns {Object} - Predicted CGPA ranges
 */
function predictFutureCgpaRanges(currentCgpa, currentCredits, remainingSemesters = 4, avgCreditsPerSem = 22) {
  if (remainingSemesters <= 0) {
    return {
      optimistic: currentCgpa,
      realistic: currentCgpa,
      pessimistic: currentCgpa,
      message: 'You have completed all semesters!',
    };
  }

  const remainingCredits = remainingSemesters * avgCreditsPerSem;
  const totalCredits = currentCredits + remainingCredits;
  const currentPoints = currentCgpa * currentCredits;

  // Optimistic target GPA: 9.5
  const optimisticPoints = currentPoints + (9.5 * remainingCredits);
  const optimisticCgpa = Math.min(10, Math.round((optimisticPoints / totalCredits) * 100) / 100);

  // Realistic target GPA: Current GPA + 0.3 (clamped between 4.0 and 9.5)
  const targetRealisticGpa = Math.max(4.0, Math.min(9.5, currentCgpa + 0.3));
  const realisticPoints = currentPoints + (targetRealisticGpa * remainingCredits);
  const realisticCgpa = Math.min(10, Math.round((realisticPoints / totalCredits) * 100) / 100);

  // Pessimistic target GPA: Current GPA - 0.5 (clamped between 4.0 and 9.5)
  const targetPessimisticGpa = Math.max(4.0, Math.min(9.5, currentCgpa - 0.5));
  const pessimisticPoints = currentPoints + (targetPessimisticGpa * remainingCredits);
  const pessimisticCgpa = Math.min(10, Math.round((pessimisticPoints / totalCredits) * 100) / 100);

  return {
    optimistic: optimisticCgpa,
    realistic: realisticCgpa,
    pessimistic: pessimisticCgpa,
    remainingSemesters,
    remainingCredits,
  };
}

/**
 * Feature 3: Generate Performance Insights and Trend Analysis
 * @param {Array} semesters - Completed semesters list
 * @returns {Object} - Trend details, best/worst terms, progression status
 */
function generatePerformanceInsights(semesters = []) {
  if (semesters.length === 0) {
    return {
      trend: 'No data',
      status: 'Stable',
      bestSemester: null,
      worstSemester: null,
      gpaDiff: 0,
    };
  }

  // Sort semesters chronologically
  const sortedSems = [...semesters].sort((a, b) => a.semesterNumber - b.semesterNumber);
  
  let best = sortedSems[0];
  let worst = sortedSems[0];

  sortedSems.forEach((sem) => {
    if (sem.gpa > best.gpa) best = sem;
    if (sem.gpa < worst.gpa) worst = sem;
  });

  let trend = 'Stable';
  let gpaDiff = 0;
  let status = 'No growth measurable yet';

  if (sortedSems.length >= 2) {
    const firstGpa = sortedSems[0].gpa;
    const lastGpa = sortedSems[sortedSems.length - 1].gpa;
    gpaDiff = Math.round((lastGpa - firstGpa) * 100) / 100;

    if (gpaDiff > 0.5) {
      trend = 'Upward';
      status = 'Great job! Your academic performance has shown significant improvement over time.';
    } else if (gpaDiff < -0.5) {
      trend = 'Downward';
      status = 'Warning: Your GPA has been in a downward trend. Consider seeking academic support.';
    } else {
      trend = 'Stable';
      status = 'Your academic progress is steady and stable. Consistency is key!';
    }
  }

  return {
    trend,
    status,
    bestSemester: { number: best.semesterNumber, name: best.semesterName, gpa: best.gpa },
    worstSemester: { number: worst.semesterNumber, name: worst.semesterName, gpa: worst.gpa },
    gpaDiff,
  };
}

/**
 * Feature 4: Identify Weak Areas & Propose Actionable Suggestions
 * @param {Array} semesters - Semesters containing subject data
 * @param {Number} currentCgpa - Cumulative CGPA
 * @returns {Object} - List of weak subjects, suggestions, study plan tips
 */
function getImprovementSuggestions(semesters = [], currentCgpa) {
  const weakSubjects = [];
  const subjectScores = [];

  semesters.forEach((sem) => {
    sem.subjects.forEach((sub) => {
      subjectScores.push({
        semesterName: sem.semesterName,
        subjectCode: sub.subjectCode,
        subjectName: sub.subjectName,
        grade: sub.grade,
        gradePoint: sub.gradePoint,
        marks: sub.marks,
      });

      // Weak subjects have grade points < 6 (equivalent to grade C, D or F) or marks < 55
      if (sub.gradePoint < 6 || sub.marks < 55) {
        weakSubjects.push({
          semesterName: sem.semesterName,
          subjectCode: sub.subjectCode,
          subjectName: sub.subjectName,
          grade: sub.grade,
          marks: sub.marks,
        });
      }
    });
  });

  // Sort lowest marks first
  weakSubjects.sort((a, b) => a.marks - b.marks);

  const tips = [];
  if (currentCgpa >= 9.0) {
    tips.push('Excellent profile! Consider taking advanced projects, peer tutoring, or Research Internships.');
    tips.push('Maintain consistency, and work on subject specialization.');
  } else if (currentCgpa >= 8.0) {
    tips.push('You are performing at a very high standard. Focus on fine details in exams to push grades to outstanding.');
    tips.push('Identify subjects where you scored B or B+ and revise core concepts.');
  } else if (currentCgpa >= 7.0) {
    tips.push('Good academic standing. To enter the 8+ bracket, aim to add 1 additional hour of daily structured revision.');
    tips.push('Review numerical formulas and write practice tests before final exams.');
  } else if (currentCgpa >= 6.0) {
    tips.push('Average standing. Work on time management during exams and prioritize assignments.');
    tips.push('Identify subjects with low scores (< 60) and consult professors or peer mentors for help.');
  } else {
    tips.push('Underperforming. Immediate intervention recommended: Create a rigid daily study schedule.');
    tips.push('Highlight weak subjects. First resolve previous failures/arrears before proceeding to advance topics.');
  }

  return {
    weakSubjects: weakSubjects.slice(0, 5), // Return top 5 weakest subjects
    generalTips: tips,
  };
}

/**
 * Feature 5: Classify Academic Standing
 * @param {Number} cgpa - Student cumulative CGPA
 * @returns {String} - Classification description
 */
function getAcademicStanding(cgpa) {
  if (cgpa >= 9.0) return 'Outstanding';
  if (cgpa >= 8.0) return 'Excellent';
  if (cgpa >= 7.0) return 'Good';
  if (cgpa >= 6.0) return 'Average';
  return 'Needs Improvement';
}

/**
 * Consolidate all AI Insights
 * @param {Array} semesters - All semesters completed
 * @param {Object} user - User document containing precomputed CGPA/credits
 * @returns {Object} - Full academic audit package
 */
function generateAcademicInsights(semesters = [], user = {}) {
  const cgpa = user.cgpa || 0.0;
  const credits = user.totalCredits || 0;
  const completedSemsCount = semesters.length;

  const failedSubjects = getFailedSubjects(semesters);
  const prediction = predictFutureCgpaRanges(cgpa, credits, 8 - completedSemsCount, 22);
  const performanceTrend = generatePerformanceInsights(semesters);
  const suggestions = getImprovementSuggestions(semesters, cgpa);
  const standing = getAcademicStanding(cgpa);

  return {
    academicStanding: standing,
    failedSubjects,
    prediction,
    performanceTrend,
    suggestions,
  };
}

module.exports = {
  getFailedSubjects,
  predictFutureCgpaRanges,
  generatePerformanceInsights,
  getImprovementSuggestions,
  getAcademicStanding,
  generateAcademicInsights,
};
