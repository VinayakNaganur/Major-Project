import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { scanAPI, mockReports, getFileUrl } from '../services/api';
import SeverityBadge from '../components/SeverityBadge';
import ConfidenceChart from '../components/ConfidenceChart';
import LoadingSpinner from '../components/LoadingSpinner';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const ReportDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReport = async () => {
      try {
        const res = await scanAPI.getReport(id);
        setReport(res.data);
      } catch {
        const mock = mockReports.find((r) => r.id === id) || { ...mockReports[0], id };
        setReport(mock);
      } finally {
        setLoading(false);
      }
    };
    fetchReport();
  }, [id]);

  const handleDownload = async () => {
    toast.success('Downloading report...');
    try {
      const res = await scanAPI.downloadReport(id);
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `report-${id}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      // Fallback: generate PDF client-side
      toast.error('Could not download from server. Please use the Results page to generate a PDF.');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this report?')) return;
    try {
      await scanAPI.deleteReport(id);
      toast.success('Report deleted');
      navigate('/reports');
    } catch {
      toast.error('Failed to delete report');
    }
  };

  if (loading) {
    return (
      <div className="page-container pt-24 flex justify-center min-h-[60vh] items-center">
        <LoadingSpinner size="lg" message="Loading report..." />
      </div>
    );
  }

  if (!report) {
    return (
      <div className="page-container pt-24 text-center">
        <h2 className="text-2xl font-bold mb-4">Report not found</h2>
        <Link to="/reports" className="btn-primary">Back to Reports</Link>
      </div>
    );
  }

  return (
    <div className="page-container pt-24">
      <div className="max-w-3xl mx-auto">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 mb-6">
          <Link to="/reports" className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors">Reports</Link>
          <span>›</span>
          <span className="text-slate-700 dark:text-slate-300 font-medium truncate">{report.disease_detected || report.detected_issue}</span>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => navigate(-1)}
            className="btn-secondary text-sm flex items-center gap-2"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back
          </button>
          <div className="flex gap-3">
            <button
              id="download-report-btn"
              onClick={handleDownload}
              className="btn-primary text-sm flex items-center gap-2"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Download
            </button>
            <button
              id="delete-report-btn"
              onClick={handleDelete}
              className="btn-danger text-sm flex items-center gap-2"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              Delete
            </button>
          </div>
        </div>

        {/* Report Header Card */}
        <div className="card p-0 mb-6 overflow-hidden">
          {/* Images Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 bg-slate-900 border-b border-slate-200 dark:border-slate-800">
            <div className="p-4 border-r border-slate-800">
              <p className="text-xs font-bold text-slate-400 mb-2 uppercase tracking-wider">Original Scan</p>
              <div className="aspect-square rounded-xl overflow-hidden bg-black flex items-center justify-center">
                <img src={getFileUrl(report.image_filename)} alt="Original" className="max-w-full max-h-full object-contain" />
              </div>
            </div>
            <div className="p-4">
              <p className="text-xs font-bold text-sky-400 mb-2 uppercase tracking-wider">AI Heatmap</p>
              <div className="aspect-square rounded-xl overflow-hidden bg-black flex items-center justify-center">
                {report.heatmap_filename ? (
                  <img src={getFileUrl(report.heatmap_filename)} alt="Heatmap" className="max-w-full max-h-full object-contain" />
                ) : (
                  <div className="text-slate-500 text-xs italic text-center p-6">No heatmap available for this scan type.</div>
                )}
              </div>
            </div>
          </div>

          <div className="p-8">
            <div className="flex items-start justify-between gap-4 mb-6">
              <div>
                <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-2">{report.disease_detected || report.detected_issue}</h1>
                <p className="text-slate-500 dark:text-slate-400 text-sm">
                  {report.scan_type} · {report.created_at ? format(new Date(report.created_at), 'MMMM dd, yyyy') : 'N/A'}
                </p>
              </div>
              <SeverityBadge severity={report.severity} />
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              <div className="space-y-4">
                {[
                  { label: 'Report ID', value: report.id },
                  { label: 'Scan Type', value: report.scan_type },
                  { label: 'Detected Issue', value: report.disease_detected || report.detected_issue },
                  { label: 'Analysis Time', value: report.created_at ? format(new Date(report.created_at), 'hh:mm a') : 'N/A' },
                ].map(({ label, value }) => (
                  <div key={label}>
                    <p className="label">{label}</p>
                    <p className="font-medium text-slate-800 dark:text-slate-100 text-sm">{value || 'N/A'}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-col items-center justify-center">
                <ConfidenceChart score={report.confidence || 85} />
              </div>
            </div>
          </div>
        </div>

        {/* Explanation */}
        <div className="card p-8">
          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2">
            <span>💡</span> What This Means
          </h2>
          <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
            {report.explanation || 'No explanation provided for this report.'}
          </p>
        </div>
      </div>
    </div>
  );
};

export default ReportDetails;
