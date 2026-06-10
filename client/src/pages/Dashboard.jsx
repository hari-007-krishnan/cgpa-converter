import React, { useState, useEffect } from 'react';
import axiosInstance from '../api/axiosInstance';
import useAuth from '../hooks/useAuth';
import Card from '../components/Card';
import Button from '../components/Button';
import { exportToExcel } from '../utils/excelExport';
import { exportToPDF } from '../utils/pdfExport';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import {
  Award,
  BookOpen,
  CheckCircle,
  XCircle,
  FileSpreadsheet,
  FileText,
  Calendar,
  Layers,
  ChevronRight
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const Dashboard = () => {
  const { user, refreshUser } = useAuth();
  const [summary, setSummary] = useState(null);
  const [charts, setCharts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exportingPDF, setExportingPDF] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        await refreshUser(); // Sync latest CGPA/credits
        const [summaryRes, chartsRes] = await Promise.all([
          axiosInstance.get('/analytics/summary'),
          axiosInstance.get('/analytics/charts'),
        ]);

        if (summaryRes.data.success) {
          setSummary(summaryRes.data.summary);
        }
        if (chartsRes.data.success) {
          setCharts(chartsRes.data.charts);
        }
      } catch (err) {
        console.error('Error fetching analytics details:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleExportExcel = () => {
    if (!summary || !summary.semesterGPAs) return;
    exportToExcel(summary.semesterGPAs, user, `${user.name.replace(/\s+/g, '_')}_transcript.xlsx`);
  };

  const handleExportPDF = async () => {
    setExportingPDF(true);
    await exportToPDF('dashboard-report-content', `${user.name.replace(/\s+/g, '_')}_academic_report.pdf`);
    setExportingPDF(false);
  };

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  // Fallbacks if no data exists yet
  const cgpaValue = summary?.cgpa || 0.0;
  const percentageValue = summary?.percentage || 0.0;
  const creditValue = summary?.totalCredits || 0;
  const passedCount = summary?.passCount || 0;
  const failedCount = summary?.failCount || 0;
  const semesterGPAs = summary?.semesterGPAs || [];

  // Colors for PieChart
  const COLORS = ['#22c55e', '#ef4444'];

  return (
    <div className="space-y-6">
      {/* Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">
            Academic Performance Console
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Welcome back, {user?.name}. Here is a summary of your academic achievements.
          </p>
        </div>
        
        {semesterGPAs.length > 0 && (
          <div className="flex items-center gap-3">
            <Button
              variant="secondary sm"
              onClick={handleExportExcel}
              className="flex items-center gap-2"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Export Excel
            </Button>
            <Button
              variant="primary sm"
              onClick={handleExportPDF}
              className="flex items-center gap-2"
              loading={exportingPDF}
            >
              <FileText className="h-4 w-4" />
              Export PDF Report
            </Button>
          </div>
        )}
      </div>

      {/* Main Report Container for PDF export */}
      <div id="dashboard-report-content" className="space-y-6 bg-transparent p-1 rounded-2xl">
        {/* PDF Header (Only visible in PDF if desired, styled for both light/dark here) */}
        <div className="hidden printing-header border-b border-slate-200 pb-4 mb-4">
          <h2 className="text-xl font-bold text-slate-800">Academic Progress Transcript</h2>
          <p className="text-sm text-slate-500">Student: {user?.name} | Reg No: {user?.registerNumber}</p>
        </div>

        {/* 4 Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card hover className="bg-gradient-to-br from-indigo-50/50 to-indigo-100/10 dark:from-indigo-950/20 dark:to-indigo-950/5 border-indigo-200/50 dark:border-indigo-900/30">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">Cumulative CGPA</p>
                <h3 className="text-3xl font-black text-slate-800 dark:text-slate-100 mt-1">{cgpaValue.toFixed(2)}</h3>
              </div>
              <div className="p-3 bg-indigo-500/10 rounded-xl text-indigo-600 dark:text-indigo-400">
                <Award className="h-6 w-6" />
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">Calculated overall average</p>
          </Card>

          <Card hover className="bg-gradient-to-br from-violet-50/50 to-violet-100/10 dark:from-violet-950/20 dark:to-violet-950/5 border-violet-200/50 dark:border-violet-900/30">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-xs font-bold text-violet-600 dark:text-violet-400 uppercase tracking-wider">Equivalent Percentage</p>
                <h3 className="text-3xl font-black text-slate-800 dark:text-slate-100 mt-1">{percentageValue.toFixed(2)}%</h3>
              </div>
              <div className="p-3 bg-violet-500/10 rounded-xl text-violet-600 dark:text-violet-400">
                <Layers className="h-6 w-6" />
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">Based on standard conversion</p>
          </Card>

          <Card hover className="bg-gradient-to-br from-emerald-50/50 to-emerald-100/10 dark:from-emerald-950/20 dark:to-emerald-950/5 border-emerald-200/50 dark:border-emerald-900/30">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Total Earned Credits</p>
                <h3 className="text-3xl font-black text-slate-800 dark:text-slate-100 mt-1">{creditValue}</h3>
              </div>
              <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-600 dark:text-emerald-400">
                <BookOpen className="h-6 w-6" />
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">Accrued course workload credits</p>
          </Card>

          <Card hover className="bg-gradient-to-br from-blue-50/50 to-blue-100/10 dark:from-blue-950/20 dark:to-blue-950/5 border-blue-200/50 dark:border-blue-900/30">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">Passed / Failed</p>
                <h3 className="text-3xl font-black text-slate-800 dark:text-slate-100 mt-1">
                  {passedCount} <span className="text-slate-400 font-normal text-xl">/</span> <span className="text-rose-500">{failedCount}</span>
                </h3>
              </div>
              <div className="p-3 bg-blue-500/10 rounded-xl text-blue-600 dark:text-blue-400 flex gap-1 items-center">
                <CheckCircle className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">Course clearing status ratio</p>
          </Card>
        </div>

        {semesterGPAs.length === 0 ? (
          <Card className="text-center py-12 space-y-4 border border-dashed border-slate-300 dark:border-slate-800">
            <Calendar className="h-12 w-12 text-slate-400 mx-auto" />
            <h3 className="text-lg font-bold text-slate-700 dark:text-slate-350">No Academic Records Available</h3>
            <p className="text-sm text-slate-500 dark:text-slate-450 max-w-md mx-auto">
              Get started by uploading a transcript scan or digital PDF using OCR, or enter your semester grades manually.
            </p>
            <div className="flex justify-center gap-3">
              <Link to="/upload">
                <Button variant="primary">Upload Transcript (OCR)</Button>
              </Link>
              <Link to="/semesters">
                <Button variant="secondary">Add Manual Semester</Button>
              </Link>
            </div>
          </Card>
        ) : (
          <>
            {/* Visual Charts section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* GPA Trend Line chart */}
              <Card className="lg:col-span-2">
                <h4 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4">
                  Semester GPA Trend
                </h4>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={charts?.gpaTrend || []} margin={{ left: -10, right: 10, top: 10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" className="dark:hidden" />
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" className="hidden dark:block" />
                      <XAxis dataKey="semesterName" stroke="#94a3b8" fontSize={11} tickLine={false} />
                      <YAxis stroke="#94a3b8" domain={[0, 10]} fontSize={11} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'rgba(255, 255, 255, 0.95)',
                          borderRadius: '12px',
                          border: 'none',
                          boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                          color: '#1e293b'
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="gpa"
                        name="SGPA"
                        stroke="#4f46e5"
                        strokeWidth={3}
                        activeDot={{ r: 8 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              {/* Credit breakdown donut */}
              <Card>
                <h4 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4">
                  Credit Account Balance
                </h4>
                <div className="h-60 w-full relative flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={charts?.creditDist || []}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {(charts?.creditDist || []).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute flex flex-col items-center">
                    <span className="text-2xl font-black text-slate-800 dark:text-slate-100">
                      {charts?.creditDist?.[0]?.value || 0}
                    </span>
                    <span className="text-[10px] uppercase font-bold text-slate-400">Earned Credits</span>
                  </div>
                </div>
                <div className="flex justify-center gap-6 mt-2 text-xs">
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-emerald-500" />
                    <span className="font-medium">Earned ({charts?.creditDist?.[0]?.value || 0})</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-red-500" />
                    <span className="font-medium">Failed ({charts?.creditDist?.[1]?.value || 0})</span>
                  </div>
                </div>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Grades Count distribution chart */}
              <Card className="lg:col-span-2">
                <h4 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4">
                  Letter Grade Distribution
                </h4>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={charts?.gradeDistribution || []} margin={{ left: -10, right: 10, top: 10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" className="dark:hidden" />
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" className="hidden dark:block" />
                      <XAxis dataKey="grade" stroke="#94a3b8" fontSize={11} tickLine={false} />
                      <YAxis stroke="#94a3b8" allowDecimals={false} fontSize={11} tickLine={false} />
                      <Tooltip />
                      <Bar dataKey="count" name="Count" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              {/* Semester List Index */}
              <Card className="flex flex-col">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Completed Semesters
                  </h4>
                  <Link to="/semesters" className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-0.5 font-medium">
                    Manage
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                  {semesterGPAs.map((sem) => (
                    <div
                      key={sem.id}
                      className="p-3.5 rounded-xl border border-slate-200/60 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/20 flex items-center justify-between"
                    >
                      <div>
                        <h5 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                          {sem.semesterName}
                        </h5>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Credits Registered: {sem.totalCredits}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-base font-black text-indigo-600 dark:text-indigo-400">
                          {sem.gpa.toFixed(2)}
                        </span>
                        <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">GPA</p>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
export default Dashboard;
