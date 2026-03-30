import { motion } from 'framer-motion';

export const ScoreRing = ({ score, size = 60, strokeWidth = 5, color = "#3b82f6" }: { score: number; size?: number; strokeWidth?: number; color?: string }) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg className="transform -rotate-90" width={size} height={size}>
        <circle
          className="text-intel-border"
          strokeWidth={strokeWidth}
          stroke="currentColor"
          fill="transparent"
          r={radius}
          cx={size / 2}
          cy={size / 2}
        />
        <circle
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          stroke={color}
          fill="transparent"
          r={radius}
          cx={size / 2}
          cy={size / 2}
          style={{ transition: 'stroke-dashoffset 1s ease-in-out' }}
        />
      </svg>
      <span className="absolute font-mono font-bold text-xs" style={{ color: score >= 80 ? '#10b981' : score >= 65 ? '#f59e0b' : '#ef4444' }}>
        {score}
      </span>
    </div>
  );
};

export const Avatar = ({ initials, color, size = 40 }: { initials: string; color: string; size?: number }) => (
  <div 
    className="rounded-full flex items-center justify-center font-display border border-opacity-50"
    style={{ 
      width: size, 
      height: size, 
      backgroundColor: `${color}20`, 
      borderColor: color,
      color: color,
      fontSize: size * 0.4
    }}
  >
    {initials}
  </div>
);

export const StatusBadge = ({ status }: { status: string }) => {
  const configs: Record<string, { label: string; color: string }> = {
    active: { label: "ACTIVE", color: "#10b981" },
    warm:   { label: "WARM",   color: "#f59e0b" },
    cold:   { label: "COLD",   color: "#9ca3af" }
  };
  const config = configs[status] || configs.cold;
  
  return (
    <div className="inline-flex items-center gap-2 px-2 py-0.5 rounded border border-intel-border bg-intel-surface text-[10px] font-mono tracking-wider font-bold">
      <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: config.color }} />
      <span style={{ color: config.color }}>{config.label}</span>
    </div>
  );
};

export const ScoreBar = ({ score }: { score: number }) => {
  const getColor = (s: number) => s >= 80 ? '#10b981' : s >= 65 ? '#f59e0b' : '#ef4444';
  return (
    <div className="w-full h-1.5 bg-intel-border rounded-full overflow-hidden">
      <motion.div 
        initial={{ width: 0 }}
        animate={{ width: `${score}%` }}
        transition={{ duration: 1, ease: "easeOut" }}
        className="h-full"
        style={{ backgroundColor: getColor(score) }}
      />
    </div>
  );
};