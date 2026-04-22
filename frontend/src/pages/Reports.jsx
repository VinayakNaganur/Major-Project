import { useState, useEffect, useMemo } from 'react';
import { scanAPI, mockReports } from '../services/api';
import ReportCard from '../components/ReportCard';
import LoadingSpinner from '../components/LoadingSpinner';

const scanTypeOptions = ['All', 'CT Scan', 'MRI Scan', 'X-Ray'];

const Reports = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('All');
  const [filterDate, setFilterDate] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const res = await scanAPI.getReports();
        setReports(res.data || []);
      } catch {
        setReports(mockReports);
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, []);

  const filtered = useMemo(() => {
    let data = [...reports];

    if (filterType !== 'All') {
      data = data.filter((r) => r.scan_type === filterType);
    }

    if (filterDate !== 'all') {
      const now = new Date();
      data = data.filter((r) => {
        const created = new Date(r.created_at);
        if (filterDate === '7d') return (now - created) <= 7 * 86400000;
        if (filterDate === '30d') return (now - created) <= 30 * 86400000;
        if (filterDate === '90d') return (now - created) <= 90 * 86400000;
        return true;
      });
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      data = data.filter(
        (r) =>
          (r.disease_detected || r.detected_issue || '').toLowerCase().includes(q) ||
          r.scan_type?.toLowerCase().includes(q)
      );
    }

    // Sort newest first
    return data.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }, [reports, filterType, filterDate, searchQuery]);

  return (
    <div className="page-container pt-24">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100 mb-2">My Reports</h1>
        <p className="text-slate-500 dark:text-slate-400">
          {reports.length} total report{reports.length !== 1 ? 's' : ''}
        </p>
      </div>

      {/* Filters */}
      <div className="card p-5 mb-6">
        <div className="flex flex-col sm:flex-row gap-4">
          {/* Search */}
          <div className="relative flex-1">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              id="reports-search"
              type="text"
              placeholder="Search reports..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-field pl-9"
            />
          </div>

          {/* Scan type filter */}
          <select
            id="filter-scan-type"
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="input-field sm:w-40"
          >
            {scanTypeOptions.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>

          {/* Date filter */}
          <select
            id="filter-date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            className="input-field sm:w-44"
          >
            <option value="all">All Time</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
          </select>
        </div>

        {/* Active filters */}
        {(filterType !== 'All' || filterDate !== 'all' || searchQuery) && (
          <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-slate-100 dark:border-slate-700">
            {filterType !== 'All' && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-sky-100 dark:bg-sky-900/30 text-sky-700 dark:text-sky-400 text-xs font-medium">
                {filterType}
                <button onClick={() => setFilterType('All')}>×</button>
              </span>
            )}
            {filterDate !== 'all' && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-teal-100 dark:bg-teal-900/30 text-teal-700 dark:text-teal-400 text-xs font-medium">
                {filterDate === '7d' ? 'Last 7 Days' : filterDate === '30d' ? 'Last 30 Days' : 'Last 90 Days'}
                <button onClick={() => setFilterDate('all')}>×</button>
              </span>
            )}
            <button
              onClick={() => { setFilterType('All'); setFilterDate('all'); setSearchQuery(''); }}
              className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 underline"
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      {/* Report List */}
      {loading ? (
        <div className="flex justify-center py-16">
          <LoadingSpinner size="md" message="Loading reports..." />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card text-center py-16">
          <div className="text-5xl mb-4">🔍</div>
          <h3 className="text-xl font-semibold text-slate-700 dark:text-slate-300 mb-2">No reports found</h3>
          <p className="text-slate-500 dark:text-slate-400 text-sm">
            {reports.length === 0 ? 'Upload your first scan to get started' : 'Try adjusting your filters'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((report) => (
            <ReportCard key={report.id} report={report} />
          ))}
        </div>
      )}
    </div>
  );
};

export default Reports;
