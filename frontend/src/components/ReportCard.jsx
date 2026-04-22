import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import SeverityBadge from './SeverityBadge';

const scanTypeIcons = {
  'CT Scan': (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0h10a2 2 0 002-2v-4m-12 4H5a2 2 0 01-2-2v-4m14 4V9m0 0H5" />
    </svg>
  ),
  'MRI Scan': (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  'X-Ray': (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  ),
};

const scanTypeColors = {
  'CT Scan': 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400',
  'MRI Scan': 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400',
  'X-Ray': 'bg-teal-50 dark:bg-teal-900/20 text-teal-600 dark:text-teal-400',
};

const ReportCard = ({ report }) => {
  const dateStr = report.created_at
    ? format(new Date(report.created_at), 'MMM dd, yyyy • hh:mm a')
    : 'Unknown date';

  return (
    <Link
      to={`/report/${report.id}`}
      className="card card-hover group animate-fade-in"
      id={`report-card-${report.id}`}
    >
      <div className="flex items-start gap-4">
        {/* Icon */}
        <div className={`p-3 rounded-xl ${scanTypeColors[report.scan_type] || 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400'} flex-shrink-0`}>
          {scanTypeIcons[report.scan_type] || (
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-1">
            <h3 className="font-semibold text-slate-800 dark:text-slate-100 group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors duration-200 truncate">
              {report.disease_detected || report.detected_issue || 'Analysis Result'}
            </h3>
            <SeverityBadge severity={report.severity} />
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">{report.scan_type}</p>
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400 dark:text-slate-500">{dateStr}</span>
            {report.confidence && (
              <span className="text-xs font-semibold text-sky-600 dark:text-sky-400">
                {report.confidence.toFixed(1)}% confident
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
};

export default ReportCard;
