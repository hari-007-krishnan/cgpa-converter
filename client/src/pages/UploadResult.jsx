import React, { useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import axiosInstance from '../api/axiosInstance';
import Card from '../components/Card';
import Button from '../components/Button';
import { calculateGPA } from '../utils/gpaCalculator';
import {
  UploadCloud,
  FileSpreadsheet,
  Plus,
  Trash2,
  AlertTriangle,
  CheckCircle,
  HelpCircle,
  FileUp,
  RotateCcw
} from 'lucide-react';

export const UploadResult = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [ocrData, setOcrData] = useState(null); // { imageId, subjects }
  
  // Semester Configuration
  const [semesterNumber, setSemesterNumber] = useState(1);
  const [academicYear, setAcademicYear] = useState('');

  // Editable Subject List
  const [subjects, setSubjects] = useState([]);

  // Setup grade-point converter helper
  const gradePointsMap = useMemo(() => ({
    'O': 10,
    'A+': 9,
    'A': 8,
    'B+': 7,
    'B': 6,
    'C': 5,
    'F': 0,
    'P': 4,
    'W': 0,
    'S': 10,
    'U': 0,
    'RA': 0,
  }), []);

  // Handle Drag & Drop File Upload
  const onDrop = useCallback(async (acceptedFiles) => {
    if (acceptedFiles.length === 0) return;
    
    const file = acceptedFiles[0];
    const formData = new FormData();
    formData.append('files', file);

    setLoading(true);
    setError('');
    setSuccess('');
    setOcrData(null);

    try {
      const res = await axiosInstance.post('/results/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (res.data.success && res.data.extractedData?.length > 0) {
        const item = res.data.extractedData[0];
        if (item.status === 'completed') {
          setOcrData({
            imageId: item.imageId,
            filename: item.filename,
          });
          
          // Map extracted data with defaults
          const mappedSubjects = (item.subjects || []).map((sub) => ({
            subjectCode: sub.subjectCode || 'SUB101',
            subjectName: sub.subjectName || 'Course Name',
            credits: Number(sub.credits) || 3,
            grade: (sub.grade || 'B').toUpperCase(),
            gradePoint: gradePointsMap[(sub.grade || 'B').toUpperCase()] ?? 6,
            marks: Number(sub.marks) || 75,
            status: sub.status || 'Pass',
          }));

          setSubjects(mappedSubjects);
          setSuccess('OCR extraction completed successfully! Please verify the courses below.');
        } else {
          setError(item.error || 'Failed to extract text. Please enter results manually.');
        }
      }
    } catch (err) {
      console.error('File upload error:', err);
      setError(err.response?.data?.message || 'Server upload failed. Ensure server is running and database connection is open.');
    } finally {
      setLoading(false);
    }
  }, [gradePointsMap]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png'],
      'application/pdf': ['.pdf'],
    },
    maxFiles: 1,
  });

  // Calculate live GPA
  const liveGpa = useMemo(() => calculateGPA(subjects), [subjects]);

  const liveCredits = useMemo(() => {
    return subjects.reduce((sum, s) => sum + (Number(s.credits) || 0), 0);
  }, [subjects]);

  // Subject Edit Handlers
  const handleSubjectChange = (index, field, value) => {
    const updated = [...subjects];
    
    if (field === 'credits' || field === 'marks') {
      updated[index][field] = value === '' ? '' : Number(value);
    } else {
      updated[index][field] = value;
    }

    // Auto-update grade points if grade changed
    if (field === 'grade') {
      const cleanedGrade = value.toUpperCase().trim();
      updated[index].grade = cleanedGrade;
      updated[index].gradePoint = gradePointsMap[cleanedGrade] ?? 0;
      
      // Auto-set status
      if (cleanedGrade === 'F' || cleanedGrade === 'RA') {
        updated[index].status = 'Fail';
      } else {
        updated[index].status = 'Pass';
      }
    }

    // Auto-update grade and points if marks changed
    if (field === 'marks' && value !== '') {
      const marksVal = Number(value);
      let newGrade = 'F';
      let newPoint = 0;

      if (marksVal >= 90) { newGrade = 'O'; newPoint = 10; }
      else if (marksVal >= 80) { newGrade = 'A+'; newPoint = 9; }
      else if (marksVal >= 70) { newGrade = 'A'; newPoint = 8; }
      else if (marksVal >= 60) { newGrade = 'B+'; newPoint = 7; }
      else if (marksVal >= 50) { newGrade = 'B'; newPoint = 6; }
      else if (marksVal >= 40) { newGrade = 'C'; newPoint = 5; }

      updated[index].grade = newGrade;
      updated[index].gradePoint = newPoint;
      updated[index].status = marksVal >= 40 ? 'Pass' : 'Fail';
    }

    setSubjects(updated);
  };

  const handleAddRow = () => {
    setSubjects([
      ...subjects,
      {
        subjectCode: '',
        subjectName: '',
        credits: 3,
        grade: 'B',
        gradePoint: 6,
        marks: 75,
        status: 'Pass',
      },
    ]);
  };

  const handleRemoveRow = (index) => {
    const updated = subjects.filter((_, i) => i !== index);
    setSubjects(updated);
  };

  const handleSaveSemester = async () => {
    if (subjects.length === 0) {
      setError('Please add at least one subject to save.');
      return;
    }

    const invalidSubject = subjects.find(
      (sub) => !sub.subjectCode || !sub.subjectName || sub.credits === '' || sub.marks === ''
    );
    if (invalidSubject) {
      setError('Please fill in all subject details (code, name, credits, marks).');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await axiosInstance.post('/results/semester', {
        semesterNumber: Number(semesterNumber),
        semesterName: `Semester ${semesterNumber}`,
        academicYear,
        subjects,
        resultImageId: ocrData?.imageId || null,
      });

      if (res.data.success) {
        navigate('/');
      }
    } catch (err) {
      console.error('Save semester error:', err);
      setError(err.response?.data?.message || 'Failed to save semester record.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setOcrData(null);
    setSubjects([]);
    setError('');
    setSuccess('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">
          Upload Results via OCR
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Upload a transcript image or digital PDF to extract subjects and grades automatically.
        </p>
      </div>

      {!ocrData ? (
        // Dropzone Area
        <Card
          {...getRootProps()}
          className={`border-2 border-dashed flex flex-col items-center justify-center p-12 text-center cursor-pointer transition-all duration-200 min-h-[350px] ${
            isDragActive
              ? 'border-indigo-600 bg-indigo-50/20 dark:border-indigo-400 dark:bg-indigo-950/20'
              : 'border-slate-350 hover:border-indigo-500/50 dark:border-slate-800 hover:bg-slate-50/50 dark:hover:bg-slate-900/10'
          }`}
        >
          <input {...getInputProps()} />
          <div className="p-4 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-2xl mb-4 shadow-sm">
            <UploadCloud className="h-10 w-10 animate-bounce" />
          </div>
          
          {loading ? (
            <div className="space-y-3">
              <h3 className="text-lg font-bold text-slate-700 dark:text-slate-200">
                Running OCR Engine...
              </h3>
              <div className="flex justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-indigo-600"></div>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
                Scanning document contents, standardizing codes, and compiling course grades. Please wait.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <h3 className="text-lg font-bold text-slate-700 dark:text-slate-200">
                {isDragActive ? 'Drop your file here...' : 'Drag & drop transcript file'}
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md">
                Supports image format scans (JPEG, JPG, PNG) and digital PDF sheets. File size limit is 10MB.
              </p>
              <div className="pt-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50/50 dark:bg-indigo-950/20 text-xs font-semibold text-indigo-600 dark:text-indigo-400 border border-indigo-100/50 dark:border-indigo-900/30">
                  <FileUp className="h-3.5 w-3.5" />
                  Select File from Device
                </span>
              </div>
            </div>
          )}
        </Card>
      ) : (
        // Editable Result Table Editor
        <div className="space-y-6">
          {/* Header configuration */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
            <Card className="md:col-span-2 flex flex-col md:flex-row items-center gap-4 py-4 px-6 bg-emerald-50/20 border-emerald-500/20 dark:bg-emerald-950/5 dark:border-emerald-900/30">
              <CheckCircle className="h-6 w-6 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div className="flex-1 text-center md:text-left">
                <h4 className="text-sm font-bold text-emerald-800 dark:text-emerald-400">
                  Active Document: {ocrData.filename}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Verify the values extracted below. Correct any misread details directly before saving.
                </p>
              </div>
              <Button variant="secondary sm" onClick={handleReset} className="flex items-center gap-1.5">
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Upload
              </Button>
            </Card>

            <Card className="py-4 px-6 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-400 uppercase font-bold">Computed GPA</p>
                <h4 className="text-2xl font-black text-indigo-600 dark:text-indigo-400">{liveGpa.toFixed(2)}</h4>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-400 uppercase font-bold">Total Credits</p>
                <h4 className="text-2xl font-black text-slate-800 dark:text-slate-100">{liveCredits}</h4>
              </div>
            </Card>
          </div>

          {/* Form settings */}
          <Card className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-450">
                Semester Number
              </label>
              <select
                value={semesterNumber}
                onChange={(e) => setSemesterNumber(Number(e.target.value))}
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-850 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((num) => (
                  <option key={num} value={num}>
                    Semester {num}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-455">
                Academic Year
              </label>
              <input
                type="text"
                placeholder="e.g. 2023-2024"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-855 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
              />
            </div>
          </Card>

          {/* Error Banner */}
          {error && (
            <div className="p-3 text-sm rounded-xl bg-red-50 border border-red-200 text-red-600 dark:bg-red-950/20 dark:border-red-900/50 dark:text-red-400 flex items-start gap-2.5">
              <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Subjects Table Grid */}
          <Card className="overflow-hidden border border-slate-200/80 dark:border-slate-800 p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-250/50 dark:border-slate-800">
                    <th className="p-4 text-xs font-bold uppercase text-slate-500">Subject Code</th>
                    <th className="p-4 text-xs font-bold uppercase text-slate-500">Subject Name</th>
                    <th className="p-4 text-xs font-bold uppercase text-slate-500 w-24">Credits</th>
                    <th className="p-4 text-xs font-bold uppercase text-slate-500 w-24">Grade</th>
                    <th className="p-4 text-xs font-bold uppercase text-slate-500 w-28">Marks</th>
                    <th className="p-4 text-xs font-bold uppercase text-slate-500 w-32">Status</th>
                    <th className="p-4 text-xs font-bold uppercase text-slate-500 w-16"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {subjects.map((sub, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/40 dark:hover:bg-slate-900/10">
                      <td className="p-3">
                        <input
                          type="text"
                          value={sub.subjectCode}
                          onChange={(e) => handleSubjectChange(idx, 'subjectCode', e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-transparent border border-transparent hover:border-slate-200 dark:hover:border-slate-700/80 focus:border-indigo-500/50 rounded-lg text-sm transition-all focus:outline-none uppercase font-semibold"
                        />
                      </td>
                      <td className="p-3">
                        <input
                          type="text"
                          value={sub.subjectName}
                          onChange={(e) => handleSubjectChange(idx, 'subjectName', e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-transparent border border-transparent hover:border-slate-200 dark:hover:border-slate-700/80 focus:border-indigo-500/50 rounded-lg text-sm transition-all focus:outline-none"
                        />
                      </td>
                      <td className="p-3">
                        <input
                          type="number"
                          value={sub.credits}
                          onChange={(e) => handleSubjectChange(idx, 'credits', e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-transparent border border-transparent hover:border-slate-200 dark:hover:border-slate-700/80 focus:border-indigo-500/50 rounded-lg text-sm transition-all focus:outline-none"
                          min="0"
                          max="10"
                        />
                      </td>
                      <td className="p-3">
                        <input
                          type="text"
                          value={sub.grade}
                          onChange={(e) => handleSubjectChange(idx, 'grade', e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-transparent border border-transparent hover:border-slate-200 dark:hover:border-slate-700/80 focus:border-indigo-500/50 rounded-lg text-sm transition-all focus:outline-none uppercase font-bold text-center"
                        />
                      </td>
                      <td className="p-3">
                        <input
                          type="number"
                          value={sub.marks}
                          onChange={(e) => handleSubjectChange(idx, 'marks', e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-transparent border border-transparent hover:border-slate-200 dark:hover:border-slate-700/80 focus:border-indigo-500/50 rounded-lg text-sm transition-all focus:outline-none"
                          min="0"
                          max="100"
                        />
                      </td>
                      <td className="p-3">
                        <select
                          value={sub.status}
                          onChange={(e) => handleSubjectChange(idx, 'status', e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-transparent border border-transparent hover:border-slate-200 dark:hover:border-slate-700/80 focus:border-indigo-500/50 rounded-lg text-sm transition-all focus:outline-none"
                        >
                          <option value="Pass">Pass</option>
                          <option value="Fail">Fail</option>
                          <option value="Absent">Absent</option>
                        </select>
                      </td>
                      <td className="p-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveRow(idx)}
                          className="text-slate-400 hover:text-rose-600 transition-colors p-1"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Bottom Actions inside table card */}
            <div className="p-4 bg-slate-50/50 dark:bg-slate-900/30 border-t border-slate-100 dark:border-slate-800 flex justify-between">
              <Button
                variant="secondary sm"
                onClick={handleAddRow}
                className="flex items-center gap-1.5"
              >
                <Plus className="h-4 w-4" />
                Add Course Row
              </Button>

              <Button
                variant="success"
                onClick={handleSaveSemester}
                loading={loading}
              >
                Save Semester Results
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
export default UploadResult;
