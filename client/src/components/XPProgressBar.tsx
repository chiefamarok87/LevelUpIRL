import { useEffect, useState } from "react";

interface XPProgressBarProps {
  current: number;
  max: number;
  label?: string;
}

export default function XPProgressBar({ current, max, label = "Daily XP" }: XPProgressBarProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const percentage = Math.min((current / max) * 100, 100);
    const timer = setTimeout(() => setProgress(percentage), 100);
    return () => clearTimeout(timer);
  }, [current, max]);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">{label}</span>
        <span className="text-sm font-mono text-muted-foreground">
          <span className="text-chart-1 font-semibold">{current}</span> / {max}
        </span>
      </div>
      <div className="h-3 bg-muted rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-chart-1 to-chart-2 rounded-full transition-all duration-500 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
