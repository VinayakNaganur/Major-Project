import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { scanAPI } from '../services/api';

const steps = [
  { id: 1, label: 'Preprocessing scan', icon: '🔄' },
  { id: 2, label: 'Running AI model', icon: '🤖' },
  { id: 3, label: 'Interpreting results', icon: '🔬' },
  { id: 4, label: 'Generating report', icon: '📋' },
];

const Analyze = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [progress, setProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState(0);
  const [error, setError] = useState(null);
  const pollingRef = useRef(null);
  const startTimeRef = useRef(Date.now());

  useEffect(() => {
    let pollCount = 0;
    const maxPolls = 24; // 2 minutes max

    const pollStatus = async () => {
      try {
        // If demo ID, simulate progress
        if (id.startsWith('demo-')) {
          pollCount++;
          const elapsed = (Date.now() - startTimeRef.current) / 1000;
          const simulatedProgress = Math.min(95, elapsed * 3.5); // ~27s to reach 95%
          setProgress(simulatedProgress);
          setCurrentStep(Math.floor(simulatedProgress / 25));

          if (simulatedProgress >= 95) {
            clearInterval(pollingRef.current);
            setTimeout(() => {
              setProgress(100);
              navigate(`/result/${id}`);
            }, 800);
          }
          return;
        }

        const res = await scanAPI.getResult(id);
        const { status, progress: serverProgress } = res.data;

        if (serverProgress !== undefined) setProgress(serverProgress);
        setCurrentStep(Math.floor((serverProgress || 0) / 25));

        if (status === 'completed') {
          clearInterval(pollingRef.current);
          setProgress(100);
          setTimeout(() => navigate(`/result/${id}`), 600);
        } else if (status === 'failed') {
          clearInterval(pollingRef.current);
          setError('Analysis failed. Please try again.');
        }

        pollCount++;
        if (pollCount >= maxPolls) {
          clearInterval(pollingRef.current);
          setError('Analysis timed out. Please try again.');
        }
      } catch (err) {
        console.error('Polling error:', err);
        // On network error, simulate progress for demo
        pollCount++;
        const elapsed = (Date.now() - startTimeRef.current) / 1000;
        const simulatedProgress = Math.min(95, elapsed * 3.5);
        setProgress(simulatedProgress);
        setCurrentStep(Math.floor(simulatedProgress / 25));
        if (simulatedProgress >= 95) {
          clearInterval(pollingRef.current);
          setTimeout(() => navigate(`/result/${id}`), 800);
        }
      }
    };

    pollingRef.current = setInterval(pollStatus, 5000);
    pollStatus(); // immediate first call

    return () => clearInterval(pollingRef.current);
  }, [id, navigate]);

  if (error) {
    return (
      <div className="page-container pt-24 flex items-center justify-center min-h-[60vh]">
        <div className="text-center max-w-md">
          <div className="text-6xl mb-6">⚠️</div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-3">Analysis Failed</h2>
          <p className="text-slate-500 dark:text-slate-400 mb-6">{error}</p>
          <button
            onClick={() => navigate(-1)}
            className="btn-primary"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container pt-24 flex items-center justify-center min-h-[70vh]">
      <div className="w-full max-w-lg text-center animate-fade-in">
        {/* Animated Scanner visual */}
        <div className="relative w-48 h-48 mx-auto mb-10">
          <div className="absolute inset-0 rounded-full bg-gradient-to-br from-sky-100 to-teal-100 dark:from-sky-900/40 dark:to-teal-900/40"></div>
          <div className="absolute inset-4 rounded-full bg-gradient-to-br from-sky-200 to-teal-200 dark:from-sky-800/60 dark:to-teal-800/60"></div>
          <div className="absolute inset-8 rounded-full bg-gradient-to-br from-sky-300 to-teal-300 dark:from-sky-700/80 dark:to-teal-700/80"></div>

          {/* Spinning rings */}
          <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-sky-500 animate-spin" style={{ animationDuration: '2s' }}></div>
          <div className="absolute inset-2 rounded-full border-4 border-transparent border-b-teal-400 animate-spin" style={{ animationDirection: 'reverse', animationDuration: '3s' }}></div>
          <div className="absolute inset-4 rounded-full border-4 border-transparent border-l-sky-300 animate-spin" style={{ animationDuration: '1.5s' }}></div>

          {/* Center icon */}
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-4xl">🧬</span>
          </div>
        </div>

        <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100 mb-3">
          Analyzing your scan...
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mb-8">
          Our AI is examining your medical image. This usually takes 15–30 seconds.
        </p>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex justify-between text-sm font-medium mb-2">
            <span className="text-slate-600 dark:text-slate-400">Progress</span>
            <span className="text-sky-600 dark:text-sky-400">{Math.round(progress)}%</span>
          </div>
          <div className="w-full h-3 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-sky-500 to-teal-500 rounded-full transition-all duration-1000 ease-out"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
        </div>

        {/* Steps */}
        <div className="grid grid-cols-2 gap-3 text-left">
          {steps.map((step, i) => {
            const isCompleted = i < currentStep;
            const isCurrent = i === currentStep;

            return (
              <div
                key={step.id}
                className={`flex items-center gap-3 p-3 rounded-xl transition-all duration-500 ${
                  isCompleted
                    ? 'bg-emerald-50 dark:bg-emerald-900/20'
                    : isCurrent
                    ? 'bg-sky-50 dark:bg-sky-900/20 border border-sky-200 dark:border-sky-800'
                    : 'bg-slate-50 dark:bg-slate-800 opacity-50'
                }`}
              >
                <span className="text-xl">
                  {isCompleted ? '✅' : isCurrent ? <span className="animate-spin inline-block">⚙️</span> : step.icon}
                </span>
                <span className={`text-xs font-medium ${
                  isCompleted ? 'text-emerald-700 dark:text-emerald-400' :
                  isCurrent ? 'text-sky-700 dark:text-sky-400' :
                  'text-slate-500 dark:text-slate-400'
                }`}>
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>

        <p className="mt-8 text-xs text-slate-400 dark:text-slate-500">
          Analysis ID: {id}
        </p>
      </div>
    </div>
  );
};

export default Analyze;
