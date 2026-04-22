const LoadingSpinner = ({ size = 'md', message = '', fullScreen = false }) => {
  const sizes = {
    sm: 'w-6 h-6',
    md: 'w-10 h-10',
    lg: 'w-16 h-16',
    xl: 'w-24 h-24',
  };

  const spinner = (
    <div className="flex flex-col items-center justify-center gap-4">
      <div className="relative">
        <div className={`${sizes[size]} rounded-full border-4 border-sky-100 dark:border-slate-700`}></div>
        <div
          className={`${sizes[size]} rounded-full border-4 border-transparent border-t-sky-500 absolute top-0 left-0 animate-spin`}
        ></div>
        <div
          className={`${sizes[size]} rounded-full border-4 border-transparent border-b-teal-400 absolute top-0 left-0 animate-spin`}
          style={{ animationDirection: 'reverse', animationDuration: '1.5s' }}
        ></div>
      </div>
      {message && (
        <p className="text-slate-500 dark:text-slate-400 text-sm font-medium animate-pulse">
          {message}
        </p>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm flex items-center justify-center z-50">
        {spinner}
      </div>
    );
  }

  return spinner;
};

export default LoadingSpinner;
