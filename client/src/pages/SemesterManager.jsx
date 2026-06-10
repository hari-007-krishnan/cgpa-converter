import React, { useState, useEffect, useMemo } from 'react';
import axiosInstance from '../api/axiosInstance';
import Card from '../components/Card';
import Button from '../components/Button';
import { calculateGPA } from '../utils/gpaCalculator';
import {
  GraduationCap,
  Plus,
  Edit2,
  Trash2,
  ChevronDown,
  ChevronUp,
  BookOpen,
  Calendar,
  AlertTriangle,
  X
} from 'lucide-react';

export const SemesterManager = () => {
  const [semesters, setSemesters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openAccordion, setOpenAccordion] = useState(null); // ID of semester open
  
  // Modal configurations for manual create/edit
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSemester, setEditingSemester] = useState(null); // semester object if editing, null if creating
  const [formSemesterNumber, setFormSemesterNumber] = useState(1);
  const [formAcademicYear, setFormAcademicYear] = useState('');
  const [formSubjects, setFormSubjects] = useState([
    { subjectCode: '', subjectName: '', credits: 3, grade: 'A', gradePoint: 8, marks: 75, status: 'Pass' }
  ]);

  const gradePointsMap = useMemo(() => ({
    'O': 10, 'A+': 9, 'A': 8, 'B+': 7, 'B': 6, 'C': 5, 'F': 0,
    'P': 4, 'W': 0, 'S': 10, 'U': 0, 'RA': 0
  }), []);

  const fetchSemesters = async () => {
    try {
      const res = await axiosInstance.get('/results/semesters');
      if (res.data.success) {
        setSemesters(res.data.semesters);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to fetch semester records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSemesters();
  }, []);

  const handleOpenCreateModal = () => {
    setEditingSemester(null);
    setFormSemesterNumber(1);
    setFormAcademicYear('');
    setFormSubjects([
      { subjectCode: '', subjectName: '', credits: 3, grade: 'A', gradePoint: 8, marks: 75, status: 'Pass' }
    ]);
    setError('');
    setModalOpen(true);
  };

  const handleOpenEditModal = (sem) => {
    setEditingSemester(sem);
    setFormSemesterNumber(sem.semesterNumber);
    setFormAcademicYear(sem.academicYear || '');
    setFormSubjects(
      sem.subjects.map((sub) => ({
        subjectCode: sub.subjectCode,
        subjectName: sub.subjectName,
        credits: sub.credits,
        grade: sub.grade,
        gradePoint: sub.gradePoint,
        marks: sub.marks,
        status: sub.status,
      }))
    );
    setError('');
    setModalOpen(true);
  };

  const handleSubjectChange = (index, field, value) => {
    const updated = [...formSubjects];
    if (field === 'credits' || field === 'marks') {
      updated[index][field] = value === '' ? '' : Number(value);
    } else {
      updated[index][field] = value;
    }

    if (field === 'grade') {
      const cleanedGrade = value.toUpperCase().trim();
      updated[index].grade = cleanedGrade;
      updated[index].gradePoint = gradePointsMap[cleanedGrade] ?? 0;
      updated[index].status = (cleanedGrade === 'F' || cleanedGrade === 'RA') ? 'Fail' : 'Pass';
    }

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

    setFormSubjects(updated);
  };

  const handleAddSubjectRow = () => {
    setFormSubjects([
      ...formSubjects,
      { subjectCode: '', subjectName: '', credits: 3, grade: 'B', gradePoint: 6, marks: 75, status: 'Pass' }
    ]);
  };

  const handleRemoveSubjectRow = (index) => {
    setFormSubjects(formSubjects.filter((_, i) => i !== index));
  };

  const handleSubmitSemester = async (e) => {
    e.preventDefault();
    setError('');

    // Validation
    const invalid = formSubjects.find((s) => !s.subjectCode || !s.subjectName || s.credits === '' || s.marks === '');
    if (invalid) {
      setError('Please fill out all subject details.');
      return;
    }

    setLoading(true);
    try {
      if (editingSemester) {
        // Update semester
        await axiosInstance.put(`/results/semester/${editingSemester._id}`, {
          semesterName: `Semester ${formSemesterNumber}`,
          academicYear: formAcademicYear,
          subjects: formSubjects,
        });
      } else {
        // Create semester
        await axiosInstance.post('/results/semester', {
          semesterNumber: Number(formSemesterNumber),
          semesterName: `Semester ${formSemesterNumber}`,
          academicYear: formAcademicYear,
          subjects: formSubjects,
        });
      }
      setModalOpen(false);
      fetchSemesters();
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to save semester record.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSemester = async (id) => {
    if (!window.confirm('Are you sure you want to delete this semester record? Overall CGPA will be recalculated.')) {
      return;
    }
    setLoading(true);
    try {
      await axiosInstance.delete(`/results/semester/${id}`);
      fetchSemesters();
    } catch (err) {
      console.error(err);
      setError('Failed to delete semester record.');
      setLoading(false);
    }
  };

  const toggleAccordion = (id) => {
    setOpenAccordion(openAccordion === id ? null : id);
  };

  // Compute live GPA for modal
  const liveGpa = useMemo(() => calculateGPA(formSubjects), [formSubjects]);

  if (loading && semesters.length === 0) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">
            Semester Management
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            View, edit, or manually record semester grades and subjects.
          </p>
        </div>
        <Button variant="primary" onClick={handleOpenCreateModal} className="flex items-center gap-1.5 self-start">
          <Plus className="h-5 w-5" />
          Add Semester
        </Button>
      </div>

      {error && !modalOpen && (
        <div className="p-3 text-sm rounded-xl bg-red-50 border border-red-200 text-red-600 dark:bg-red-950/20 dark:border-red-900/50 dark:text-red-400 flex items-start gap-2.5">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {semesters.length === 0 ? (
        <Card className="text-center py-16 space-y-4 border border-dashed">
          <GraduationCap className="h-14 w-14 text-slate-400 mx-auto" />
          <h3 className="text-xl font-bold text-slate-700 dark:text-slate-300">No Semester Records</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            You haven't recorded any semesters yet. Click the "Add Semester" button above to add results manually.
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {semesters.map((sem) => {
            const isOpen = openAccordion === sem._id;
            return (
              <Card key={sem._id} className="p-0 overflow-hidden">
                {/* Accordion Trigger Header */}
                <div
                  onClick={() => toggleAccordion(sem._id)}
                  className="flex items-center justify-between p-5 cursor-pointer hover:bg-slate-50/50 dark:hover:bg-slate-900/20 transition-all select-none"
                >
                  <div className="flex items-center gap-4">
                    <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-xl">
                      <GraduationCap className="h-6 w-6" />
                    </div>
                    <div>
                      <h4 className="text-base font-bold text-slate-800 dark:text-slate-200">
                        {sem.semesterName}
                      </h4>
                      <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                        <Calendar className="h-3 w-3" />
                        {sem.academicYear || 'Academic Year Not Specified'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-6">
                    <div className="text-right">
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">GPA</p>
                      <h5 className="text-xl font-black text-indigo-600 dark:text-indigo-400">
                        {sem.gpa.toFixed(2)}
                      </h5>
                    </div>
                    <div className="text-right hidden sm:block">
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Credits</p>
                      <h5 className="text-xl font-black text-slate-700 dark:text-slate-350">
                        {sem.totalCredits}
                      </h5>
                    </div>

                    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => handleOpenEditModal(sem)}
                        className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/35 rounded-lg transition-colors"
                        title="Edit Semester"
                      >
                        <Edit2 className="h-4.5 w-4.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteSemester(sem._id)}
                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/35 rounded-lg transition-colors"
                        title="Delete Semester"
                      >
                        <Trash2 className="h-4.5 w-4.5" />
                      </button>
                      <div className="text-slate-400 ml-1">
                        {isOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Collapsible Panel content */}
                {isOpen && (
                  <div className="border-t border-slate-100 dark:border-slate-800 p-5 bg-slate-50/30 dark:bg-slate-900/10">
                    <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200/80 dark:border-slate-800 text-xs font-bold uppercase text-slate-400">
                            <th className="p-3.5 pl-5">Code</th>
                            <th className="p-3.5">Course Name</th>
                            <th className="p-3.5 w-24 text-center">Credits</th>
                            <th className="p-3.5 w-24 text-center">Grade</th>
                            <th className="p-3.5 w-24 text-center">Marks</th>
                            <th className="p-3.5 w-28 text-center">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                          {sem.subjects.map((sub, idx) => (
                            <tr key={idx} className="hover:bg-slate-50/40 dark:hover:bg-slate-900/10">
                              <td className="p-3.5 pl-5 font-mono font-bold text-slate-650 dark:text-slate-300">
                                {sub.subjectCode}
                              </td>
                              <td className="p-3.5 text-slate-700 dark:text-slate-250 font-medium">
                                {sub.subjectName}
                              </td>
                              <td className="p-3.5 text-center font-semibold">{sub.credits}</td>
                              <td className="p-3.5 text-center">
                                <span className={`inline-flex px-2 py-1 rounded-md text-xs font-bold ${
                                  sub.grade === 'O' || sub.grade.startsWith('A')
                                    ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400'
                                    : sub.grade === 'F' || sub.grade === 'RA'
                                    ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400'
                                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-350'
                                }`}>
                                  {sub.grade}
                                </span>
                              </td>
                              <td className="p-3.5 text-center font-mono font-medium">{sub.marks}</td>
                              <td className="p-3.5 text-center">
                                <span className={`inline-flex items-center gap-1 text-xs font-bold ${
                                  sub.status === 'Pass'
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-rose-655 dark:text-rose-400'
                                }`}>
                                  <span className={`w-1.5 h-1.5 rounded-full ${
                                    sub.status === 'Pass' ? 'bg-emerald-500' : 'bg-rose-500'
                                  }`} />
                                  {sub.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Reusable Modal for Semester Add/Edit Form */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <Card className="w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700/80 pb-4 mb-4">
              <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                {editingSemester ? `Edit ${editingSemester.semesterName}` : 'Add Semester Manually'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Error Banner inside modal */}
            {error && (
              <div className="p-3 text-sm rounded-xl bg-red-50 border border-red-200 text-red-600 dark:bg-red-950/20 dark:border-red-900/50 dark:text-red-400 flex items-start gap-2.5 mb-4">
                <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Modal Form Scroll Area */}
            <form onSubmit={handleSubmitSemester} className="flex-1 overflow-y-auto space-y-6 pr-1">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Semester Number
                  </label>
                  <select
                    value={formSemesterNumber}
                    onChange={(e) => setFormSemesterNumber(Number(e.target.value))}
                    disabled={!!editingSemester} // Lock semester number on edit
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((num) => (
                      <option key={num} value={num}>
                        Semester {num}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Academic Year
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 2021-2022"
                    value={formAcademicYear}
                    onChange={(e) => setFormAcademicYear(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                  />
                </div>

                <Card className="py-2.5 px-4 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/20 border-slate-200/50">
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold uppercase">Computed GPA</span>
                    <h4 className="text-xl font-extrabold text-indigo-650 dark:text-indigo-400 leading-none mt-0.5">{liveGpa.toFixed(2)}</h4>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 font-bold uppercase">Total Credits</span>
                    <h4 className="text-xl font-extrabold text-slate-700 dark:text-slate-200 leading-none mt-0.5">
                      {formSubjects.reduce((sum, s) => sum + (Number(s.credits) || 0), 0)}
                    </h4>
                  </div>
                </Card>
              </div>

              {/* Editable Subjects Table inside modal */}
              <div className="space-y-3">
                <h4 className="text-sm font-bold text-slate-500 uppercase tracking-wider">
                  Course Subject Elements
                </h4>
                <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-900">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200/80 dark:border-slate-800 text-xs font-bold uppercase text-slate-400">
                        <th className="p-3">Course Code</th>
                        <th className="p-3">Subject Name</th>
                        <th className="p-3 w-20 text-center">Credits</th>
                        <th className="p-3 w-20 text-center">Grade</th>
                        <th className="p-3 w-20 text-center">Marks</th>
                        <th className="p-3 w-28 text-center">Status</th>
                        <th className="p-3 w-12 text-center"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {formSubjects.map((sub, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/40 dark:hover:bg-slate-900/10">
                          <td className="p-2">
                            <input
                              type="text"
                              value={sub.subjectCode}
                              onChange={(e) => handleSubjectChange(idx, 'subjectCode', e.target.value)}
                              placeholder="CS101"
                              className="w-full px-2 py-1.5 bg-slate-50/50 dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-sm uppercase font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500"
                              required
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={sub.subjectName}
                              onChange={(e) => handleSubjectChange(idx, 'subjectName', e.target.value)}
                              placeholder="Programming in C"
                              className="w-full px-2 py-1.5 bg-slate-50/50 dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                              required
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              value={sub.credits}
                              onChange={(e) => handleSubjectChange(idx, 'credits', e.target.value)}
                              className="w-full px-2 py-1.5 bg-slate-50/50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-center focus:outline-none"
                              min="0"
                              max="10"
                              required
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={sub.grade}
                              onChange={(e) => handleSubjectChange(idx, 'grade', e.target.value)}
                              className="w-full px-2 py-1.5 bg-slate-50/50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-center uppercase font-bold focus:outline-none"
                              required
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              value={sub.marks}
                              onChange={(e) => handleSubjectChange(idx, 'marks', e.target.value)}
                              className="w-full px-2 py-1.5 bg-slate-50/50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-center focus:outline-none"
                              min="0"
                              max="100"
                              required
                            />
                          </td>
                          <td className="p-2">
                            <select
                              value={sub.status}
                              onChange={(e) => handleSubjectChange(idx, 'status', e.target.value)}
                              className="w-full px-2 py-1.5 bg-slate-50/50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-sm focus:outline-none"
                            >
                              <option value="Pass">Pass</option>
                              <option value="Fail">Fail</option>
                              <option value="Absent">Absent</option>
                            </select>
                          </td>
                          <td className="p-2 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveSubjectRow(idx)}
                              disabled={formSubjects.length <= 1}
                              className="text-slate-400 hover:text-rose-650 hover:bg-rose-50 dark:hover:bg-rose-950/20 p-1.5 rounded-lg disabled:opacity-40"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <Button
                  variant="secondary sm"
                  onClick={handleAddSubjectRow}
                  className="flex items-center gap-1"
                >
                  <Plus className="h-4 w-4" />
                  Add Course Row
                </Button>
              </div>

              {/* Modal Footer Actions */}
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <Button variant="secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button variant="primary" type="submit">
                  {editingSemester ? 'Save Changes' : 'Record Semester'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
};
export default SemesterManager;
