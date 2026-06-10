import React, { useState, useEffect, useMemo } from 'react';
import axiosInstance from '../api/axiosInstance';
import Card from '../components/Card';
import Button from '../components/Button';
import { predictCGPA } from '../utils/gpaCalculator';
import { TrendingUp, Plus, Trash2, HelpCircle, GraduationCap, Percent, Lightbulb } from 'lucide-react';

export const Predictor = () => {
  const [currentSemesters, setCurrentSemesters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [futureSemesters, setFutureSemesters] = useState([
    { id: '1', credits: 22, expectedGpa: 8.5 }
  ]);

  useEffect(() => {
    const fetchSemesters = async () => {
      try {
        const res = await axiosInstance.get('/results/semesters');
        if (res.data.success) {
          setCurrentSemesters(res.data.semesters);
        }
      } catch (err) {
        console.error('Error fetching semesters:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSemesters();
  }, []);

  // Compute current summary metrics
  const currentSummary = useMemo(() => {
    let totalCredits = 0;
    let totalPoints = 0;
    currentSemesters.forEach((sem) => {
      totalCredits += sem.totalCredits || 0;
      totalPoints += (sem.gpa || 0) * (sem.totalCredits || 0);
    });
    const cgpa = totalCredits > 0 ? totalPoints / totalCredits : 0.0;
    return {
      cgpa: Math.round(cgpa * 100) / 100,
      totalCredits,
    };
  }, [currentSemesters]);

  // Compute live prediction
  const predictedCgpa = useMemo(() => {
    return predictCGPA(currentSemesters, futureSemesters);
  }, [currentSemesters, futureSemesters]);

  const handleFutureSemesterChange = (id, field, value) => {
    const updated = futureSemesters.map((sem) => {
      if (sem.id === id) {
        return {
          ...sem,
          [field]: field === 'expectedGpa' ? Math.max(0, Math.min(10, parseFloat(value) || 0)) : (parseInt(value) || 0),
        };
      }
      return sem;
    });
    setFutureSemesters(updated);
  };

  const handleAddFutureSemester = () => {
    const nextNum = currentSemesters.length + futureSemesters.length + 1;
    if (nextNum > 8) {
      alert('standard academic curriculum is limited to 8 semesters.');
      return;
    }
    setFutureSemesters([
      ...futureSemesters,
      {
        id: Date.now().toString(),
        credits: 22,
        expectedGpa: 8.0,
      },
    ]);
  };

  const handleRemoveFutureSemester = (id) => {
    setFutureSemesters(futureSemesters.filter((sem) => sem.id !== id));
  };

  // Predict equivalent percentage
  const predictedPercentage = useMemo(() => {
    return Math.round(predictedCgpa * 9.5 * 100) / 100;
  }, [predictedCgpa]);

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">
          CGPA Predictor Sandbox
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Simulate future semester GPAs to see exactly how they influence your cumulative CGPA.
        </p>
      </div>

      {/* Main layout grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Simulator controls */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">Future Semester Estimations</h3>
                <p className="text-xs text-slate-500">Adjust the workloads and expected grade points below.</p>
              </div>
              <Button
                variant="secondary sm"
                onClick={handleAddFutureSemester}
                className="flex items-center gap-1"
              >
                <Plus className="h-4 w-4" />
                Add Semester
              </Button>
            </div>

            {futureSemesters.length === 0 ? (
              <div className="text-center py-8 text-slate-400">
                No future semesters added. Click "Add Semester" to begin simulations.
              </div>
            ) : (
              <div className="space-y-4">
                {futureSemesters.map((sem, index) => (
                  <div
                    key={sem.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-slate-50/40 dark:bg-slate-900/10 flex flex-col sm:flex-row items-center gap-6"
                  >
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-300 min-w-[120px]">
                      <GraduationCap className="h-4.5 w-4.5 text-indigo-500" />
                      Simulation #{index + 1}
                    </div>

                    {/* Expected GPA slider / input */}
                    <div className="flex-1 w-full space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-slate-500">Target GPA</span>
                        <span className="text-indigo-600 dark:text-indigo-400 font-bold">{sem.expectedGpa.toFixed(2)}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <input
                          type="range"
                          min="0"
                          max="10"
                          step="0.05"
                          value={sem.expectedGpa}
                          onChange={(e) => handleFutureSemesterChange(sem.id, 'expectedGpa', e.target.value)}
                          className="flex-1 h-2 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                        />
                        <input
                          type="number"
                          min="0"
                          max="10"
                          step="0.1"
                          value={sem.expectedGpa}
                          onChange={(e) => handleFutureSemesterChange(sem.id, 'expectedGpa', e.target.value)}
                          className="w-16 px-2 py-1 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-bold focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Credits input */}
                    <div className="w-full sm:w-28 space-y-1">
                      <label className="text-xs font-semibold text-slate-500">Credits</label>
                      <input
                        type="number"
                        min="1"
                        max="30"
                        value={sem.credits}
                        onChange={(e) => handleFutureSemesterChange(sem.id, 'credits', e.target.value)}
                        className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-center font-bold focus:outline-none"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveFutureSemester(sem.id)}
                      className="text-slate-400 hover:text-rose-600 p-2 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-lg transition-colors sm:self-end"
                    >
                      <Trash2 className="h-4.5 w-4.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Prediction Results board */}
        <div className="space-y-6">
          <Card className="bg-gradient-to-tr from-indigo-600 to-indigo-750 text-white relative overflow-hidden shadow-xl shadow-indigo-500/20">
            {/* Background design accents */}
            <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-white/5 rounded-full blur-xl" />
            <div className="absolute -left-10 -top-10 w-40 h-40 bg-indigo-400/20 rounded-full blur-xl" />

            <div className="relative space-y-6">
              <div className="flex items-center gap-2 text-indigo-150 uppercase tracking-wider font-bold text-xs">
                <TrendingUp className="h-4.5 w-4.5" />
                Simulation Summary
              </div>

              <div className="space-y-1">
                <p className="text-sm text-indigo-100">Predicted Overall CGPA</p>
                <h2 className="text-5xl font-black">{predictedCgpa.toFixed(2)}</h2>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-white/10 pt-4 text-sm">
                <div>
                  <span className="text-indigo-150 text-xs block">Equivalent Percentage</span>
                  <span className="font-bold text-lg">{predictedPercentage.toFixed(2)}%</span>
                </div>
                <div>
                  <span className="text-indigo-150 text-xs block">Simulated Total Credits</span>
                  <span className="font-bold text-lg">
                    {currentSummary.totalCredits +
                      futureSemesters.reduce((sum, s) => sum + (s.credits || 0), 0)}
                  </span>
                </div>
              </div>
            </div>
          </Card>

          {/* Current Academic standing info */}
          <Card className="space-y-4">
            <h4 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <HelpCircle className="h-4.5 w-4.5 text-indigo-500" />
              Starting Point
            </h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl">
                <span className="text-slate-400 text-xs block">Current CGPA</span>
                <span className="font-extrabold text-slate-800 dark:text-slate-200">
                  {currentSummary.cgpa.toFixed(2)}
                </span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl">
                <span className="text-slate-400 text-xs block">Completed Credits</span>
                <span className="font-extrabold text-slate-800 dark:text-slate-200">
                  {currentSummary.totalCredits}
                </span>
              </div>
            </div>
          </Card>

          {/* Practical Tips */}
          <Card className="bg-amber-50/15 border-amber-500/25 dark:bg-amber-950/5 dark:border-amber-900/30 py-4 px-5">
            <div className="flex gap-3">
              <Lightbulb className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
              <div className="text-sm space-y-1">
                <h5 className="font-bold text-amber-800 dark:text-amber-400">Simulation Tip</h5>
                <p className="text-xs text-slate-550 dark:text-slate-400 leading-relaxed">
                  Semesters with higher credit loads have a greater impact on your cumulative CGPA. Focus your efforts on core courses carrying 4 or more credits to maximize improvement.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
export default Predictor;
