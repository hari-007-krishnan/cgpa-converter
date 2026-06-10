/**
 * OCR Text Parsing Utility
 * Cleans raw text from Tesseract and uses regular expressions to extract structured subjects:
 * Subject Code, Subject Name, Credits, Grade, Marks, and Status.
 */

/**
 * Preprocesses raw OCR text to remove noise, standardize whitespace, and line endings.
 * @param {String} text - Raw output from Tesseract
 * @returns {String} - Cleaned text
 */
function cleanRawText(text) {
  if (!text) return '';
  return text
    .replace(/\r\n/g, '\n') // Normalize line breaks
    .replace(/\r/g, '\n')
    .replace(/[^\x20-\x7E\n]/g, '') // Remove non-printable characters
    .replace(/[ \t]+/g, ' ') // Collapse multiple spaces/tabs into a single space
    .trim();
}

/**
 * Normalizes common OCR misread errors.
 * E.g., zero misread as 'O', one misread as 'l' or 'I' in codes.
 * @param {String} code - Raw subject code string
 * @returns {String} - Restructured subject code
 */
function correctOcrCodeErrors(code) {
  if (!code) return '';
  let corrected = code.toUpperCase().trim();
  // Subject codes are usually 2-4 uppercase letters followed by 3-4 digits.
  // If the digits part contains letters like 'O', 'I', 'L', correct them.
  const codeRegex = /^([A-Z]{2,4})([0-9A-Z]{3,5})$/;
  const match = corrected.match(codeRegex);

  if (match) {
    let prefix = match[1];
    let suffix = match[2];

    // Replace common OCR errors in the numeric suffix
    suffix = suffix
      .replace(/O/g, '0')
      .replace(/I/g, '1')
      .replace(/L/g, '1')
      .replace(/Z/g, '2')
      .replace(/S/g, '5')
      .replace(/B/g, '8');

    corrected = prefix + suffix;
  }
  return corrected;
}

/**
 * Parses raw text into a structured array of subject details.
 * @param {String} rawText - Raw OCR text
 * @returns {Array} - Array of subject objects
 */
function parseTranscriptText(rawText) {
  const cleanedText = cleanRawText(rawText);
  const lines = cleanedText.split('\n');
  const subjects = [];

  // Regex for identifying a Subject Code
  // e.g., CS101, MA201, GE3101, HS2111, CS-8491, etc.
  const subjectCodeRegex = /\b([A-Z]{2,5}[-]?\d{3,4}[A-Z]?)\b/;

  // Common grade patterns
  const gradeRegex = /\b(O|A\+|A|B\+|B|C|D|F|P|W|S|U|RA)\b/i;

  // Status patterns
  const statusRegex = /\b(Pass|Fail|Absent|PASSED|FAILED|ABS)\b/i;

  lines.forEach((line) => {
    const codeMatch = line.match(subjectCodeRegex);
    if (!codeMatch) return; // Skip lines without a subject code

    const rawCode = codeMatch[1];
    const correctedCode = correctOcrCodeErrors(rawCode);

    // Extract numbers from line to find marks, credits
    // Filter out numbers that match parts of the subject code
    const numbers = [];
    const numberMatches = line.match(/\b\d+(\.\d+)?\b/g) || [];
    numberMatches.forEach((num) => {
      // Avoid capturing the numeric part of the subject code as marks/credits
      if (rawCode.includes(num)) return;
      numbers.push(parseFloat(num));
    });

    // Extract grade
    const gradeMatch = line.match(gradeRegex);
    const grade = gradeMatch ? gradeMatch[1].toUpperCase() : 'B';

    // Extract status
    const statusMatch = line.match(statusRegex);
    let status = 'Pass';
    if (statusMatch) {
      const matchVal = statusMatch[1].toUpperCase();
      if (matchVal === 'FAIL' || matchVal === 'FAILED') {
        status = 'Fail';
      } else if (matchVal === 'ABSENT' || matchVal === 'ABS') {
        status = 'Absent';
      }
    } else if (grade === 'F' || grade === 'RA') {
      status = 'Fail';
    }

    // Determine Credits (usually a small float or integer, between 1 and 6)
    let credits = 3; // Default fallback
    const creditsIndex = numbers.findIndex((n) => n >= 1 && n <= 6 && n % 0.5 === 0);
    if (creditsIndex !== -1) {
      credits = numbers[creditsIndex];
      numbers.splice(creditsIndex, 1); // Remove from pool so it's not matched as marks
    }

    // Determine Marks (usually 0 to 100)
    let marks = 75; // Default fallback
    const marksIndex = numbers.findIndex((n) => n >= 0 && n <= 100);
    if (marksIndex !== -1) {
      marks = numbers[marksIndex];
    } else if (grade === 'F') {
      marks = 30; // Fail fallback
    }

    // Extract Subject Name by removing code, grade, status, and numbers from the line
    let subjectName = line;
    subjectName = subjectName.replace(rawCode, '');
    if (gradeMatch) subjectName = subjectName.replace(gradeMatch[0], '');
    if (statusMatch) subjectName = subjectName.replace(statusMatch[0], '');
    
    // Remove numbers from the name text
    numberMatches.forEach((num) => {
      subjectName = subjectName.replace(new RegExp(`\\b${num}\\b`, 'g'), '');
    });

    // Clean up subject name string
    subjectName = subjectName
      .replace(/[^A-Za-z0-9\s&]/g, '') // remove special characters
      .replace(/\s+/g, ' ')
      .trim();

    // If subjectName ends up empty, assign a default placeholder
    if (!subjectName || subjectName.length < 3) {
      subjectName = `Extracted Subject ${correctedCode}`;
    }

    // Establish confidence metrics (for UI review warning indicators)
    const confidence = {
      subjectCode: 0.9,
      subjectName: subjectName.includes('Extracted Subject') ? 0.4 : 0.8,
      credits: creditsIndex !== -1 ? 0.9 : 0.5,
      grade: gradeMatch ? 0.9 : 0.5,
      marks: marksIndex !== -1 ? 0.9 : 0.5,
    };

    subjects.push({
      subjectCode: correctedCode,
      subjectName,
      credits,
      grade,
      marks,
      status,
      confidence,
    });
  });

  return subjects;
}

module.exports = {
  cleanRawText,
  correctOcrCodeErrors,
  parseTranscriptText,
};
