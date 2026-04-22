const SeverityBadge = ({ severity }) => {
  const styles = {
    Low: 'badge-low',
    Medium: 'badge-medium',
    High: 'badge-high',
  };

  const icons = {
    Low: '✓',
    Medium: '⚠',
    High: '✕',
  };

  return (
    <span className={styles[severity] || 'badge bg-slate-100 text-slate-600'}>
      <span className="mr-1">{icons[severity] || '?'}</span>
      {severity || 'Unknown'}
    </span>
  );
};

export default SeverityBadge;
