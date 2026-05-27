import { useEffect, useState } from "react";

interface LevelDisplayProps {
  currentXP: number;
  xpForNextLevel: number;
  level: number;
}

const LEVEL_TITLES = [
  { min: 1,  max: 2,   title: "Beginner Grinder",    color: "text-muted-foreground" },
  { min: 3,  max: 5,   title: "Rising Player",        color: "text-chart-3" },
  { min: 6,  max: 10,  title: "Focused Player",       color: "text-chart-3" },
  { min: 11, max: 20,  title: "Disciplined Builder",  color: "text-chart-1" },
  { min: 21, max: 30,  title: "Veteran Achiever",     color: "text-chart-1" },
  { min: 31, max: 50,  title: "Elite Performer",      color: "text-chart-2" },
  { min: 51, max: 999, title: "IRL Champion",         color: "text-chart-4" },
];

export default function LevelDisplay({ currentXP, xpForNextLevel, level }: LevelDisplayProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const percentage = (currentXP / xpForNextLevel) * 100;
    const timer = setTimeout(() => setProgress(percentage), 100);
    return () => clearTimeout(timer);
  }, [currentXP, xpForNextLevel]);

  const getLevelTitle = (lvl: number) => {
    return LEVEL_TITLES.find(t => lvl >= t.min && lvl <= t.max) || LEVEL_TITLES[LEVEL_TITLES.length - 1];
  };

  const titleInfo = getLevelTitle(level);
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
            stroke="url(#levelGradient)"
            strokeWidth="8"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-700 ease-out"
          />
          <defs>
            <linearGradient id="levelGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="hsl(var(--chart-1))" />
              <stop offset="100%" stopColor="hsl(var(--chart-2))" />
            </linearGradient>
          </defs>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-5xl font-bold font-display text-primary">{level}</span>
          <span className="text-xs text-muted-foreground uppercase tracking-widest">Level</span>
        </div>
      </div>

      <div className="text-center space-y-1">
        <p className={`text-sm font-semibold font-display tracking-wide ${titleInfo.color}`} data-testid="text-level-title">
          {titleInfo.title}
        </p>
        <p className="text-xs text-muted-foreground">
          <span className="font-mono font-semibold text-foreground">{currentXP}</span>
          {" / "}
          <span className="font-mono">{xpForNextLevel}</span>
          {" XP to next level"}
        </p>
      </div>
    </div>
  );
}
