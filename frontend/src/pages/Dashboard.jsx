import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { scanAPI, mockReports } from '../services/api';
import ReportCard from '../components/ReportCard';
import LoadingSpinner from '../components/LoadingSpinner';

const quickUploads = [
  { type: 'ct', label: 'CT Scan', icon: '🧠', color: 'from-purple-500 to-indigo-600', bg: 'from-purple-50 to-indigo-50 dark:from-purple-900/20 dark:to-indigo-900/20' },
  { type: 'mri', label: 'MRI Scan', icon: '🔬', color: 'from-sky-500 to-teal-500', bg: 'from-sky-50 to-teal-50 dark:from-sky-900/20 dark:to-teal-900/20' },
  { type: 'xray', label: 'X-Ray', icon: '📡', color: 'from-teal-500 to-emerald-500', bg: 'from-teal-50 to-emerald-50 dark:from-teal-900/20 dark:to-emerald-900/20' },
];

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const res = await scanAPI.getReports({ limit: 5 });
        setReports(res.data.reports || []);
      } catch {
        setReports(mockReports.slice(0, 5));
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, []);

  const getTimeOfDay = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="page-container pt-24">
      {/* ─── Welcome Banner ──────────────────────────────────────────────── */}
      <div className="bg-gradient-to-r from-sky-600 to-teal-600 rounded-3xl p-8 mb-8 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-20 translate-x-20"></div>
        <div className="absolute bottom-0 left-20 w-40 h-40 bg-white/10 rounded-full translate-y-10"></div>
        <div className="relative">
          <p className="text-sky-100 text-sm font-medium mb-1">{getTimeOfDay()},</p>
          <h1 className="text-3xl font-bold mb-2">{user?.name || 'User'} 👋</h1>
          <p className="text-sky-100 text-sm">
            Role: <span className="font-semibold text-white">{user?.role || 'Patient'}</span> · {user?.email}
          </p>
          <div className="mt-6">
            <Link
              to="/upload/ct"
              id="dashboard-quick-upload"
              className="inline-flex items-center gap-2 bg-white text-sky-600 font-bold py-2.5 px-6 rounded-xl hover:bg-sky-50 transition-all duration-200 shadow-lg text-sm"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
              </svg>
              Upload New Scan
            </Link>
          </div>
        </div>
      </div>

      {/* ─── Quick Upload Cards ───────────────────────────────────────────── */}
      <div className="mb-8">
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-4">Quick Upload</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {quickUploads.map((item) => (
            <button
              key={item.type}
              id={`quick-upload-${item.type}`}
              onClick={() => navigate(`/upload/${item.type}`)}
              className={`group p-5 rounded-2xl bg-gradient-to-br ${item.bg} border border-slate-100 dark:border-slate-700 hover:-translate-y-1 hover:shadow-lg transition-all duration-300 text-left w-full`}
            >
              <span className="text-3xl mb-3 block">{item.icon}</span>
              <span className={`text-base font-bold bg-gradient-to-r ${item.color} bg-clip-text text-transparent`}>
                {item.label}
              </span>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Click to upload →</p>
            </button>
          ))}
        </div>
      </div>

      {/* ─── Stats Row ───────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Scans', value: reports.length, icon: '📊', color: 'text-sky-600' },
          { label: 'This Month', value: reports.filter(r => new Date(r.created_at).getMonth() === new Date().getMonth()).length, icon: '📅', color: 'text-teal-600' },
          { label: 'High Severity', value: reports.filter(r => r.severity === 'High').length, icon: '⚠️', color: 'text-red-600' },
          { label: 'Avg Confidence', value: reports.length ? `${(reports.reduce((a, r) => a + (r.confidence || 0), 0) / reports.length).toFixed(0)}%` : 'N/A', icon: '🎯', color: 'text-emerald-600' },
        ].map((stat) => (
          <div key={stat.label} className="card text-center p-5">
            <div className="text-2xl mb-1">{stat.icon}</div>
            <div className={`text-2xl font-bold ${stat.color} mb-1`}>{stat.value}</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* ─── Recent Reports ───────────────────────────────────────────────── */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">Recent Reports</h2>
          <Link to="/reports" className="text-sm text-sky-600 dark:text-sky-400 hover:underline font-medium">
            View All →
          </Link>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <LoadingSpinner size="md" message="Loading your reports..." />
          </div>
        ) : reports.length === 0 ? (
          <div className="card text-center py-12">
            <div className="text-4xl mb-4">📂</div>
            <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-300 mb-2">No reports yet</h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">Upload your first scan to get started</p>
            <Link to="/upload/ct" className="btn-primary inline-flex">
              Upload Scan
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {reports.map((report) => (
              <ReportCard key={report.id} report={report} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
