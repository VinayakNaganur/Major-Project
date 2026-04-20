import { RadialBarChart, RadialBar, ResponsiveContainer, PolarAngleAxis } from 'recharts';

const ConfidenceChart = ({ score }) => {
  const data = [{ value: score, fill: score >= 80 ? '#22c55e' : score >= 60 ? '#f59e0b' : '#ef4444' }];

  const color = score >= 80 ? '#22c55e' : score >= 60 ? '#f59e0b' : '#ef4444';
  const label = score >= 80 ? 'High Confidence' : score >= 60 ? 'Moderate Confidence' : 'Low Confidence';

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-48 h-48">
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart
            cx="50%"
            cy="50%"
            innerRadius="65%"
            outerRadius="90%"
            data={data}
            startAngle={90}
            endAngle={-270}
          >
            <PolarAngleAxis
              type="number"
              domain={[0, 100]}
              angleAxisId={0}
              tick={false}
            />
            <RadialBar
              background={{ fill: '#e2e8f0' }}
              dataKey="value"
              cornerRadius={10}
              angleAxisId={0}
            />
          </RadialBarChart>
        </ResponsiveContainer>
        {/* Center Text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold" style={{ color }}>
            {score.toFixed(1)}%
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400 mt-1">Confidence</span>
        </div>
      </div>
      <span
        className="mt-2 text-sm font-semibold px-3 py-1 rounded-full"
        style={{
          backgroundColor: `${color}20`,
          color,
        }}
      >
        {label}
      </span>
    </div>
  );
};

export default ConfidenceChart;
