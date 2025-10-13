import { useEffect, useState } from "react";

interface LevelDisplayProps {
  currentXP: number;
  xpForNextLevel: number;
  level: number;
}

export default function LevelDisplay({ currentXP, xpForNextLevel, level }: LevelDisplayProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const percentage = (currentXP / xpForNextLevel) * 100;
    const timer = setTimeout(() => setProgress(percentage), 100);
    return () => clearTimeout(timer);
  }, [currentXP, xpForNextLevel]);

  const getLevelTitle = (lvl: number) => {
    if (lvl < 5) return "Beginner";
    if (lvl < 15) return "Advanced";
    if (lvl < 30) return "Expert";
    return "Master";
  };

  const circumference = 2 * Math.PI * 70;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative w-40 h-40">
        <svg className="w-full h-full -rotate-90">
          <circle
            cx="80"
            cy="80"
            r="70"
            fill="none"
            stroke="hsl(var(--muted))"
            strokeWidth="8"
          />
          <circle
            cx="80"
            cy="80"
            r="70"
            fill="none"
            stroke="url(#gradient)"
            strokeWidth="8"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-500 ease-out"
          />
          <defs>
            <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="hsl(var(--chart-1))" />
              <stop offset="100%" stopColor="hsl(var(--chart-2))" />
            </linearGradient>
          </defs>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-5xl font-bold font-display text-primary">{level}</span>
          <span className="text-sm text-muted-foreground uppercase tracking-wide">{getLevelTitle(level)}</span>
        </div>
      </div>
      <div className="text-center">
        <p className="text-sm text-muted-foreground">
          <span className="font-mono font-semibold text-foreground">{currentXP}</span> / <span className="font-mono">{xpForNextLevel}</span> XP
        </p>
      </div>
    </div>
  );
}
