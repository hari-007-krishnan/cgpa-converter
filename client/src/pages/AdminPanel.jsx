import React, { useState, useEffect } from 'react';
import axiosInstance from '../api/axiosInstance';
import Card from '../components/Card';
import Button from '../components/Button';
import {
  ShieldAlert,
  Users,
  Layers,
  FileSpreadsheet,
  Award,
  Plus,
  Trash2,
  Edit,
  CheckCircle,
  HelpCircle,
  AlertTriangle,
  FolderOpen
} from 'lucide-react';

export const AdminPanel = () => {
  const [activeTab, setActiveTab] = useState('stats'); // 'stats' | 'users' | 'scales'
  
  // Platform statistics
  const [stats, setStats] = useState(null);
  // Users list
  const [users, setUsers] = useState([]);
  // Grade systems list
  const [gradeSystems, setGradeSystems] = useState([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Custom grading system form modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingScale, setEditingScale] = useState(null); // scale object if editing, null if creating
  const [scaleName, setScaleName] = useState('');
  const [scaleIsDefault, setScaleIsDefault] = useState(false);
  const [scaleFormula, setScaleFormula] = useState('cgpa * 9.5');
  const [scaleMappings, setScaleMappings] = useState([
    { grade: 'O', minMarks: 90, maxMarks: 100, gradePoint: 10 },
    { grade: 'A+', minMarks: 80, maxMarks: 89, gradePoint: 9 },
    { grade: 'A', minMarks: 70, maxMarks: 79, gradePoint: 8 },
    { grade: 'B+', minMarks: 60, maxMarks: 69, gradePoint: 7 },
    { grade: 'B', minMarks: 50, maxMarks: 59, gradePoint: 6 },
    { grade: 'C', minMarks: 40, maxMarks: 49, gradePoint: 5 },
    { grade: 'F', minMarks: 0, maxMarks: 39, gradePoint: 0 },
  ]);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes, scalesRes] = await Promise.all([
        axiosInstance.get('/admin/stats'),
        axiosInstance.get('/admin/users'),
        axiosInstance.get('/admin/grade-systems'),
      ]);

      if (statsRes.data.success) setStats(statsRes.data.stats);
      if (usersRes.data.success) setUsers(usersRes.data.users);
      if (scalesRes.data.success) setGradeSystems(scalesRes.data.gradeSystems);
    } catch (err) {
      console.error(err);
      setError('Failed to retrieve administrator dashboard statistics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleOpenCreateScale = () => {
    setEditingScale(null);
    setScaleName('');
    setScaleIsDefault(false);
    setScaleFormula('cgpa * 9.5');
    setScaleMappings([
      { grade: 'O', minMarks: 90, maxMarks: 100, gradePoint: 10 },
      { grade: 'A+', minMarks: 85, maxMarks: 89, gradePoint: 9 },
      { grade: 'A', minMarks: 75, maxMarks: 84, gradePoint: 8 },
      { grade: 'B+', minMarks: 65, maxMarks: 74, gradePoint: 7 },
      { grade: 'B', minMarks: 55, maxMarks: 64, gradePoint: 6 },
      { grade: 'C', minMarks: 50, maxMarks: 54, gradePoint: 5 },
      { grade: 'F', minMarks: 0, maxMarks: 49, gradePoint: 0 },
    ]);
    setError('');
    setModalOpen(true);
  };

  const handleOpenEditScale = (scale) => {
    setEditingScale(scale);
    setScaleName(scale.name);
    setScaleIsDefault(scale.isDefault);
    setScaleFormula(scale.percentageFormula || 'cgpa * 9.5');
    setScaleMappings(
      scale.mappings.map((m) => ({
        grade: m.grade,
        minMarks: m.minMarks,
        maxMarks: m.maxMarks,
        gradePoint: m.gradePoint,
      }))
    );
    setError('');
    setModalOpen(true);
  };

  const handleMappingChange = (index, field, value) => {
    const updated = [...scaleMappings];
    updated[index][field] = field === 'grade' ? value : Number(value);
    setScaleMappings(updated);
  };

  const handleAddMappingRow = () => {
    setScaleMappings([
      ...scaleMappings,
      { grade: '', minMarks: 0, maxMarks: 100, gradePoint: 0 }
    ]);
  };

  const handleRemoveMappingRow = (index) => {
    setScaleMappings(scaleMappings.filter((_, i) => i !== index));
  };

  const handleSubmitScale = async (e) => {
    e.preventDefault();
    setError('');

    if (!scaleName) {
      setError('Please provide a name for the grading system');
      return;
    }

    // Mapping validations
    const invalidMapping = scaleMappings.find((m) => !m.grade || m.minMarks === '' || m.maxMarks === '' || m.gradePoint === '');
    if (invalidMapping) {
      setError('Please complete all grade mapping parameters.');
      return;
    }

    try {
      if (editingScale) {
        await axiosInstance.put(`/admin/grade-systems/${editingScale._id}`, {
          name: scaleName,
          isDefault: scaleIsDefault,
          mappings: scaleMappings,
          percentageFormula: scaleFormula,
        });
      } else {
        await axiosInstance.post('/admin/grade-systems', {
          name: scaleName,
          isDefault: scaleIsDefault,
          mappings: scaleMappings,
          percentageFormula: scaleFormula,
        });
      }
      setModalOpen(false);
      loadAdminData();
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to save grading system.');
    }
  };

  const handleDeleteScale = async (id) => {
    if (!window.confirm('Delete this grading scale? Current semester configurations mapped to this scale may be disrupted.')) {
      return;
    }
    try {
      const res = await axiosInstance.delete(`/admin/grade-systems/${id}`);
      if (res.data.success) {
        loadAdminData();
      }
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Failed to delete scale.');
    }
  };

  if (loading && !stats) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">
            Admin Management Console
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Monitor platform metrics, directory entries, and manage grading system rules.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 space-x-6">
        <button
          onClick={() => setActiveTab('stats')}
          className={`pb-3.5 text-sm font-semibold border-b-2 transition-all ${
            activeTab === 'stats'
              ? 'border-indigo-650 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400 font-bold'
              : 'border-transparent text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
          }`}
        >
          Platform Stats
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`pb-3.5 text-sm font-semibold border-b-2 transition-all ${
            activeTab === 'users'
              ? 'border-indigo-655 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400 font-bold'
              : 'border-transparent text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
          }`}
        >
          Students Directory ({users.length})
        </button>
        <button
          onClick={() => setActiveTab('scales')}
          className={`pb-3.5 text-sm font-semibold border-b-2 transition-all ${
            activeTab === 'scales'
              ? 'border-indigo-650 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400 font-bold'
              : 'border-transparent text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
          }`}
        >
          Grading Scales CRUD
        </button>
      </div>

      {error && !modalOpen && (
        <div className="p-3 text-sm rounded-xl bg-red-50 border border-red-200 text-red-600 dark:bg-red-950/20 dark:border-red-900/50 dark:text-red-400 flex items-start gap-2.5">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Tab Contents: Platform Stats */}
      {activeTab === 'stats' && stats && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card hover className="bg-gradient-to-br from-indigo-50/30 to-indigo-100/10">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] uppercase font-bold text-indigo-650 tracking-wider">Registered Students</span>
                  <h3 className="text-3xl font-black text-slate-800 dark:text-slate-100 mt-1">{stats.totalStudents}</h3>
                </div>
                <div className="p-2.5 bg-indigo-500/10 rounded-xl text-indigo-650">
                  <Users className="h-6 w-6" />
                </div>
              </div>
            </Card>

            <Card hover className="bg-gradient-to-br from-violet-50/30 to-violet-100/10">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] uppercase font-bold text-violet-650 tracking-wider">Transcript Uploads</span>
                  <h3 className="text-3xl font-black text-slate-800 dark:text-slate-100 mt-1">{stats.totalUploads}</h3>
                </div>
                <div className="p-2.5 bg-violet-500/10 rounded-xl text-violet-650">
                  <FileSpreadsheet className="h-6 w-6" />
                </div>
              </div>
            </Card>

            <Card hover className="bg-gradient-to-br from-emerald-50/30 to-emerald-100/10">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] uppercase font-bold text-emerald-650 tracking-wider">Semesters Uploaded</span>
                  <h3 className="text-3xl font-black text-slate-800 dark:text-slate-100 mt-1">{stats.semestersCreated}</h3>
                </div>
                <div className="p-2.5 bg-emerald-500/10 rounded-xl text-emerald-655">
                  <Layers className="h-6 w-6" />
                </div>
              </div>
            </Card>

            <Card hover className="bg-gradient-to-br from-blue-50/30 to-blue-100/10">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] uppercase font-bold text-blue-650 tracking-wider">Platform Average CGPA</span>
                  <h3 className="text-3xl font-black text-slate-800 dark:text-slate-100 mt-1">{stats.averageCgpa.toFixed(2)}</h3>
                </div>
                <div className="p-2.5 bg-blue-500/10 rounded-xl text-blue-650">
                  <Award className="h-6 w-6" />
                </div>
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2 space-y-4">
              <h4 className="text-sm font-bold text-slate-500 uppercase tracking-wider">
                Enrollment Distribution by Department
              </h4>
              <div className="overflow-x-auto rounded-xl border border-slate-200/50 dark:border-slate-800 bg-white dark:bg-slate-900">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200/80 dark:border-slate-800 text-xs font-bold uppercase text-slate-400">
                      <th className="p-3 pl-5">Department</th>
                      <th className="p-3 w-32 text-center">Students Count</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                    {stats.departmentStats?.map((dept, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                        <td className="p-3 pl-5 font-semibold text-slate-700 dark:text-slate-350">{dept.department}</td>
                        <td className="p-3 text-center font-bold">{dept.count}</td>
                      </tr>
                    ))}
                    {(!stats.departmentStats || stats.departmentStats.length === 0) && (
                      <tr>
                        <td colSpan="2" className="p-4 text-center text-slate-400">No departmental statistics compiled yet.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Tab Contents: Students Directory */}
      {activeTab === 'users' && (
        <Card className="p-0 overflow-hidden border border-slate-200/80 dark:border-slate-800">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200/80 dark:border-slate-800 text-xs font-bold uppercase text-slate-400">
                  <th className="p-4 pl-6">Student Info</th>
                  <th className="p-4">Reg Number</th>
                  <th className="p-4">Department</th>
                  <th className="p-4">Batch</th>
                  <th className="p-4 text-center">CGPA</th>
                  <th className="p-4 text-center">Total Credits</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {users.map((student) => (
                  <tr key={student._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                    <td className="p-4 pl-6">
                      <div className="font-bold text-slate-800 dark:text-slate-200">{student.name}</div>
                      <div className="text-xs text-slate-450 mt-0.5">{student.email}</div>
                    </td>
                    <td className="p-4 font-semibold font-mono text-slate-600 dark:text-slate-400">{student.registerNumber}</td>
                    <td className="p-4 font-medium">{student.department || 'Not Specified'}</td>
                    <td className="p-4 text-slate-500 font-semibold">{student.batch || 'Not Specified'}</td>
                    <td className="p-4 text-center">
                      <span className="inline-flex px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-650 dark:text-indigo-400 font-bold">
                        {student.cgpa ? student.cgpa.toFixed(2) : '0.00'}
                      </span>
                    </td>
                    <td className="p-4 text-center font-bold text-slate-600 dark:text-slate-450">{student.totalCredits || 0}</td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr>
                    <td colSpan="6" className="p-6 text-center text-slate-400">No registered students found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Tab Contents: Grading Scales */}
      {activeTab === 'scales' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h4 className="text-sm font-bold text-slate-500 uppercase tracking-wider">Active Grading Scale Templates</h4>
            <Button variant="primary sm" onClick={handleOpenCreateScale} className="flex items-center gap-1">
              <Plus className="h-4 w-4" />
              New Grade Template
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {gradeSystems.map((scale) => (
              <Card key={scale._id} className="relative space-y-4 border border-slate-200/80 dark:border-slate-800">
                <div className="flex justify-between items-start">
                  <div>
                    <h5 className="font-extrabold text-slate-850 dark:text-slate-200 flex items-center gap-2">
                      {scale.name}
                      {scale.isDefault && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400 border border-emerald-200/30">
                          Active Default
                        </span>
                      )}
                    </h5>
                    <p className="text-[11px] text-slate-400 font-semibold mt-1">Formula: {scale.percentageFormula || 'cgpa * 9.5'}</p>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEditScale(scale)}
                      className="p-1.5 text-slate-400 hover:text-indigo-650 hover:bg-slate-50 dark:hover:bg-slate-900 rounded"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                    {!scale.isDefault && (
                      <button
                        onClick={() => handleDeleteScale(scale._id)}
                        className="p-1.5 text-slate-400 hover:text-rose-650 hover:bg-rose-50 dark:hover:bg-slate-900 rounded"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="border border-slate-200/50 dark:border-slate-800 rounded-xl overflow-hidden text-xs bg-slate-50/20">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-100/60 dark:bg-slate-900/50 border-b border-slate-200/80 dark:border-slate-800 font-bold uppercase text-slate-400 text-[10px]">
                        <th className="p-2 pl-3">Grade</th>
                        <th className="p-2">Marks Range</th>
                        <th className="p-2 text-center">Grade Point</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-medium">
                      {scale.mappings?.slice(0, 7).map((m, idx) => (
                        <tr key={idx}>
                          <td className="p-2 pl-3 font-bold text-indigo-600 dark:text-indigo-400">{m.grade}</td>
                          <td className="p-2 text-slate-600 dark:text-slate-400">{m.minMarks} - {m.maxMarks}</td>
                          <td className="p-2 text-center font-extrabold">{m.gradePoint}</td>
                        </tr>
                      ))}
                      {scale.mappings?.length > 7 && (
                        <tr>
                          <td colSpan="3" className="p-1.5 text-center text-slate-400 italic font-normal text-[10px]">
                            + {scale.mappings.length - 7} more mappings
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Modal for Grading Scale Add/Edit Form */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-sm">
          <Card className="w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700/80 pb-4 mb-4">
              <h3 className="text-lg font-bold text-slate-850 dark:text-slate-100 flex items-center gap-2">
                <FolderOpen className="h-5 w-5 text-indigo-650" />
                {editingScale ? `Edit Scale Template` : 'Create Grading Scale'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              >
                <span className="text-sm font-bold">Close</span>
              </button>
            </div>

            {/* Error Banner inside modal */}
            {error && (
              <div className="p-3 text-sm rounded-xl bg-red-50 border border-red-200 text-red-600 dark:bg-red-950/20 dark:border-red-900/50 dark:text-red-400 flex items-start gap-2.5 mb-4">
                <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Scroll form elements */}
            <form onSubmit={handleSubmitScale} className="flex-1 overflow-y-auto space-y-5 pr-1">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5 col-span-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Template Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Standard 10-Point Scale"
                    value={scaleName}
                    onChange={(e) => setScaleName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-sm focus:outline-none"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Percentage Conversion Formula
                  </label>
                  <input
                    type="text"
                    placeholder="cgpa * 9.5"
                    value={scaleFormula}
                    onChange={(e) => setScaleFormula(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-sm focus:outline-none font-mono"
                    required
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is-default-checkbox"
                  checked={scaleIsDefault}
                  onChange={(e) => setScaleIsDefault(e.target.checked)}
                  className="h-4.5 w-4.5 rounded border-slate-300 dark:border-slate-800 text-indigo-600 focus:ring-indigo-500"
                />
                <label htmlFor="is-default-checkbox" className="text-sm font-semibold text-slate-750 dark:text-slate-300">
                  Set this Template as Default Grading Scale (Unsets previous default templates automatically)
                </label>
              </div>

              {/* Editable mappings */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Grade Mapping Parameters
                  </h4>
                  <Button variant="secondary sm" onClick={handleAddMappingRow} className="flex items-center gap-1.5">
                    <Plus className="h-4 w-4" /> Add Row
                  </Button>
                </div>

                <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200/80 dark:border-slate-800 text-xs font-bold uppercase text-slate-400">
                        <th className="p-3">Grade Letter</th>
                        <th className="p-3 w-28 text-center">Min Marks</th>
                        <th className="p-3 w-28 text-center">Max Marks</th>
                        <th className="p-3 w-28 text-center">Grade Point</th>
                        <th className="p-3 w-12 text-center"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                      {scaleMappings.map((m, idx) => (
                        <tr key={idx}>
                          <td className="p-2">
                            <input
                              type="text"
                              value={m.grade}
                              onChange={(e) => handleMappingChange(idx, 'grade', e.target.value)}
                              placeholder="e.g. A+"
                              className="w-full px-2.5 py-1.5 bg-slate-50/50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-center uppercase font-bold"
                              required
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              value={m.minMarks}
                              onChange={(e) => handleMappingChange(idx, 'minMarks', e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-slate-50/50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-center font-bold"
                              min="0"
                              max="100"
                              required
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              value={m.maxMarks}
                              onChange={(e) => handleMappingChange(idx, 'maxMarks', e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-slate-50/50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-center font-bold"
                              min="0"
                              max="100"
                              required
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              value={m.gradePoint}
                              onChange={(e) => handleMappingChange(idx, 'gradePoint', e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-slate-50/50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-center font-bold"
                              min="0"
                              max="10"
                              required
                            />
                          </td>
                          <td className="p-2 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveMappingRow(idx)}
                              className="text-slate-400 hover:text-rose-650 p-1.5 rounded-lg"
                            >
                              <Trash2 className="h-4.5 w-4.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Modal Actions */}
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <Button variant="secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button variant="primary" type="submit">
                  Save Grading Template
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
};
export default AdminPanel;
