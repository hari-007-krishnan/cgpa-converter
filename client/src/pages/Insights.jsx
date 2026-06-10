import React, { useState, useEffect } from 'react';
import axiosInstance from '../api/axiosInstance';
import Card from '../components/Card';
import {
  Sparkles,
  TrendingUp,
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle,
  HelpCircle,
  TrendingDown,
  Info,
  Clock
} from 'lucide-react';

export const Insights = () => {
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchInsights = async () => {
      try {
        const res = await axiosInstance.get('/analytics/insights');
        if (res.data.success) {
          setInsights(res.data.insights);
        }
      } catch (err) {
        console.error('Error loading insights:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchInsights();
  }, []);

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  const standingColors = {
    'Outstanding': 'bg-indigo-50 border-indigo-200 text-indigo-650 dark:bg-indigo-950/40 dark:border-indigo-900/50 dark:text-indigo-400',
    'Excellent': 'bg-emerald-50 border-emerald-250 text-emerald-600 dark:bg-emerald-950/40 dark:border-emerald-900/50 dark:text-emerald-400',
    'Good': 'bg-blue-50 border-blue-200 text-blue-600 dark:bg-blue-950/40 dark:border-blue-900/50 dark:text-blue-400',
    'Average': 'bg-amber-50 border-amber-200 text-amber-600 dark:bg-amber-950/40 dark:border-amber-900/50 dark:text-amber-400',
    'Needs Improvement': 'bg-rose-50 border-rose-200 text-rose-600 dark:bg-rose-950/40 dark:border-rose-900/50 dark:text-rose-400',
  };

  const standing = insights?.academicStanding || 'Average';
  const failedSubjects = insights?.failedSubjects || [];
  const prediction = insights?.prediction || {};
  const trend = insights?.performanceTrend || {};
  const suggestions = insights?.suggestions || {};
  const weakSubjects = suggestions.weakSubjects || [];
  const generalTips = suggestions.generalTips || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">
          AI Academic Audit & Insights
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Personalized study recommendations, weakness analysis, and GPA projections.
        </p>
      </div>

      {/* Top Banner: Academic Standing */}
      <Card className={`border flex flex-col sm:flex-row items-center gap-6 p-6 ${standingColors[standing] || standingColors.Average}`}>
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl shadow-sm">
          <Award className="h-10 w-10 text-indigo-600 dark:text-indigo-400" />
        </div>
        <div className="text-center sm:text-left flex-1 space-y-1">
          <span className="text-xs uppercase font-extrabold tracking-widest text-slate-400">Academic Standing</span>
          <h2 className="text-3xl font-black tracking-tight">{standing}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {trend.status || 'Keep up the consistent effort! Revision details and recommendations are cataloged below.'}
          </p>
        </div>
      </Card>

      {/* Grid containing trends and predictions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Trend analysis */}
        <Card className="space-y-4">
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
            {trend.trend === 'Upward' ? (
              <TrendingUp className="h-5 w-5 text-emerald-500" />
            ) : trend.trend === 'Downward' ? (
              <TrendingDown className="h-5 w-5 text-rose-500" />
            ) : (
              <Clock className="h-5 w-5 text-indigo-500" />
            )}
            Trend & Term Analysis
          </h3>
          <div className="space-y-3.5 text-sm">
            <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl flex justify-between items-center">
              <span className="text-slate-400 font-medium">Trajectory Profile</span>
              <span className={`font-bold px-2 py-0.5 rounded text-xs ${
                trend.trend === 'Upward' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400' :
                trend.trend === 'Downward' ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-400' :
                'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}>{trend.trend || 'Stable'}</span>
            </div>

            {trend.bestSemester && (
              <div className="p-3.5 border border-slate-200/50 dark:border-slate-800/80 rounded-xl space-y-1">
                <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Best Semester</span>
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-slate-850 dark:text-slate-200">{trend.bestSemester.name}</span>
                  <span className="font-extrabold text-indigo-600 dark:text-indigo-400">{trend.bestSemester.gpa.toFixed(2)}</span>
                </div>
              </div>
            )}

            {trend.worstSemester && (
              <div className="p-3.5 border border-slate-200/50 dark:border-slate-800/80 rounded-xl space-y-1">
                <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Lowest Semester</span>
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-slate-850 dark:text-slate-200">{trend.worstSemester.name}</span>
                  <span className="font-extrabold text-slate-600 dark:text-slate-400">{trend.worstSemester.gpa.toFixed(2)}</span>
                </div>
              </div>
            )}
          </div>
        </Card>

        {/* GPA target ranges */}
        <Card className="lg:col-span-2 space-y-4">
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-indigo-500" />
            Graduation CGPA Target Ranges
          </h3>
          <p className="text-xs text-slate-500">
            Projections assuming {prediction.remainingSemesters || 0} remaining semesters ({prediction.remainingCredits || 0} credits) remaining in curriculum.
          </p>

          {prediction.remainingSemesters <= 0 ? (
            <div className="p-6 bg-slate-50 dark:bg-slate-900 rounded-2xl text-center text-sm font-semibold text-slate-500">
              {prediction.message || 'Projections are compiled for ongoing curriculums.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="p-4 bg-rose-50/20 border border-rose-500/10 dark:bg-rose-950/5 dark:border-rose-900/20 rounded-2xl text-center space-y-2">
                <span className="text-[10px] uppercase font-bold text-rose-500 tracking-wider">Pessimistic (Target 6.0)</span>
                <h4 className="text-3xl font-black text-rose-600 dark:text-rose-400">
                  {prediction.pessimistic?.toFixed(2)}
                </h4>
                <p className="text-[10px] text-slate-400 leading-tight">If GPA slips in future courses</p>
              </div>

              <div className="p-4 bg-indigo-50/20 border border-indigo-500/10 dark:bg-indigo-950/5 dark:border-indigo-900/20 rounded-2xl text-center space-y-2">
                <span className="text-[10px] uppercase font-bold text-indigo-500 tracking-wider">Realistic (Target +0.3)</span>
                <h4 className="text-3xl font-black text-indigo-600 dark:text-indigo-400">
                  {prediction.realistic?.toFixed(2)}
                </h4>
                <p className="text-[10px] text-slate-400 leading-tight">With standard steady growth</p>
              </div>

              <div className="p-4 bg-emerald-50/20 border border-emerald-500/10 dark:bg-emerald-950/5 dark:border-emerald-900/20 rounded-2xl text-center space-y-2">
                <span className="text-[10px] uppercase font-bold text-emerald-500 tracking-wider">Optimistic (Target 9.5)</span>
                <h4 className="text-3xl font-black text-emerald-600 dark:text-emerald-400">
                  {prediction.optimistic?.toFixed(2)}
                </h4>
                <p className="text-[10px] text-slate-400 leading-tight">By securing outstanding grades</p>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Critical Action: Arrears/Fails tracking */}
      {failedSubjects.length > 0 && (
        <Card className="border border-red-200 dark:border-red-900/40 bg-red-50/10 dark:bg-red-950/5 p-5">
          <div className="flex gap-4">
            <AlertTriangle className="h-6 w-6 text-red-500 shrink-0 mt-0.5" />
            <div className="space-y-3 flex-1">
              <div>
                <h4 className="text-base font-bold text-red-800 dark:text-red-400 flex items-center gap-1.5">
                  Arrears & Failed Courses Warning ({failedSubjects.length})
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Resolve these previous course arrear blocks first to restore standard GPA calculations.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {failedSubjects.map((sub, idx) => (
                  <div key={idx} className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-red-100 dark:border-red-950/50 flex justify-between items-center text-sm">
                    <div>
                      <span className="font-mono font-bold text-red-600 dark:text-red-400 uppercase text-xs">
                        {sub.subjectCode}
                      </span>
                      <p className="font-semibold text-slate-700 dark:text-slate-350 truncate max-w-[180px]">
                        {sub.subjectName}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-slate-450 block font-medium">{sub.semesterName}</span>
                      <span className="font-extrabold text-red-655 dark:text-red-400">Grade: {sub.grade}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Suggestions and suggestions breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Improvement Tips */}
        <Card className="lg:col-span-2 space-y-4">
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-emerald-500" />
            Actionable Study Recommendations
          </h3>
          {generalTips.length === 0 ? (
            <div className="p-4 text-center text-sm text-slate-400">No suggestions compiled. Upload semesters first.</div>
          ) : (
            <ul className="space-y-3">
              {generalTips.map((tip, idx) => (
                <li key={idx} className="flex gap-3 items-start text-sm">
                  <div className="p-1 bg-emerald-50 dark:bg-emerald-950/50 rounded-lg text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5">
                    <Info className="h-3.5 w-3.5" />
                  </div>
                  <span className="text-slate-700 dark:text-slate-300 font-medium leading-relaxed">{tip}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Weak Courses List */}
        <Card className="space-y-4">
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-indigo-500" />
            Weak Subjects Catalog
          </h3>
          <p className="text-xs text-slate-500">Courses where marks are &lt; 55 or grade point &lt; 6.</p>
          
          {weakSubjects.length === 0 ? (
            <div className="p-4 text-center text-xs text-emerald-600 dark:text-emerald-400 font-semibold bg-emerald-50/20 rounded-xl">
              Amazing! No weak courses flagged in your records.
            </div>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {weakSubjects.map((sub, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl border border-slate-200/60 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/10 flex justify-between items-center text-xs"
                >
                  <div className="flex-1 overflow-hidden">
                    <span className="font-mono font-bold text-slate-500 dark:text-slate-450 uppercase">
                      {sub.subjectCode}
                    </span>
                    <p className="font-semibold text-slate-700 dark:text-slate-300 truncate pr-2">
                      {sub.subjectName}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-amber-600 dark:text-amber-450 block">Grade {sub.grade}</span>
                    <span className="text-[10px] text-slate-400">Marks: {sub.marks}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
export default Insights;
