import * as XLSX from 'xlsx';

export const exportToExcel = (semesters, studentInfo, filename = 'academic_transcript.xlsx') => {
  if (!semesters || semesters.length === 0) {
    console.error('No semesters to export');
    return;
  }

  // Create workbook
  const wb = XLSX.utils.book_new();

  // 1. Prepare Summary Sheet
  const summaryData = [
    { Field: 'Student Name', Value: studentInfo.name || '' },
    { Field: 'Register Number', Value: studentInfo.registerNumber || '' },
    { Field: 'Department', Value: studentInfo.department || 'Not Specified' },
    { Field: 'Batch', Value: studentInfo.batch || 'Not Specified' },
    { Field: 'Cumulative CGPA', Value: studentInfo.cgpa ? studentInfo.cgpa.toFixed(2) : '0.00' },
    { Field: 'Total Credits Registered', Value: studentInfo.totalCredits || 0 },
    { Field: 'Total Semesters Completed', Value: semesters.length },
  ];

  const summarySheet = XLSX.utils.json_to_sheet(summaryData);
  XLSX.utils.book_append_sheet(wb, summarySheet, 'Academic Summary');

  // 2. Prepare Detailed Courses Sheet
  const coursesData = [];
  semesters.forEach((sem) => {
    sem.subjects.forEach((sub) => {
      coursesData.push({
        'Semester': sem.semesterName || `Semester ${sem.semesterNumber}`,
        'Academic Year': sem.academicYear || '',
        'Subject Code': sub.subjectCode,
        'Subject Name': sub.subjectName,
        'Credits': sub.credits,
        'Grade': sub.grade,
        'Grade Point': sub.gradePoint,
        'Marks Obtained': sub.marks,
        'Status': sub.status,
      });
    });
  });

  const coursesSheet = XLSX.utils.json_to_sheet(coursesData);
  XLSX.utils.book_append_sheet(wb, coursesSheet, 'Course Details');

  // 3. Prepare Semester Wise GPAs Sheet
  const semesterGpaData = semesters.map((sem) => ({
    'Semester Number': sem.semesterNumber,
    'Semester Name': sem.semesterName,
    'Academic Year': sem.academicYear || '',
    'GPA': sem.gpa ? sem.gpa.toFixed(2) : '0.00',
    'Total Credits': sem.totalCredits,
    'Earned Credits': sem.earnedCredits,
  }));

  const semesterSheet = XLSX.utils.json_to_sheet(semesterGpaData);
  XLSX.utils.book_append_sheet(wb, semesterSheet, 'Semester Summary');

  // Trigger Excel file download
  XLSX.writeFile(wb, filename);
};
