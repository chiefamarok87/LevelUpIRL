import { useMemo } from "react";
import { Card } from "@/components/ui/card";
import { BarChart2 } from "lucide-react";

interface Completion {
  completedDate: string;
  xpEarned: number;
}

interface AnalyticsHeatmapProps {
  completions: Completion[];
  days?: number;
}

function getDateRange(days: number): string[] {
  const dates: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dates.push(d.toISOString().split('T')[0]);
  }
  return dates;
}

const DAYS_SHORT = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export default function AnalyticsHeatmap({ completions, days = 28 }: AnalyticsHeatmapProps) {
  const dates = useMemo(() => getDateRange(days), [days]);

  const xpByDate = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of completions) {
      map[c.completedDate] = (map[c.completedDate] || 0) + c.xpEarned;
    }
    return map;
  }, [completions]);

  const maxXP = useMemo(() => Math.max(1, ...Object.values(xpByDate)), [xpByDate]);

  const getIntensity = (date: string) => {
    const xp = xpByDate[date] || 0;
    if (xp === 0) return 0;
    const ratio = xp / maxXP;
    if (ratio > 0.75) return 4;
    if (ratio > 0.5)  return 3;
    if (ratio > 0.25) return 2;
    return 1;
  };

  const intensityClass = (level: number) => {
    switch (level) {
      case 4: return "bg-chart-1 opacity-100";
      case 3: return "bg-chart-1 opacity-70";
      case 2: return "bg-chart-1 opacity-40";
      case 1: return "bg-chart-1 opacity-20";
      default: return "bg-muted opacity-30";
    }
  };

  // Pad start so first date aligns to correct weekday
  const firstDayOfWeek = new Date(dates[0]).getDay(); // 0=Sun
  const paddedDates: (string | null)[] = [
    ...Array(firstDayOfWeek).fill(null),
    ...dates,
  ];

  const totalXP = Object.values(xpByDate).reduce((s, v) => s + v, 0);
  const activeDays = Object.keys(xpByDate).filter(d => xpByDate[d] > 0).length;

  return (
    <Card className="p-5" data-testid="card-analytics-heatmap">
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-chart-1/15 flex items-center justify-center shrink-0">
            <BarChart2 className="w-5 h-5 text-chart-1" />
          </div>
          <div>
            <h3 className="font-semibold text-base">Activity Heatmap</h3>
            <p className="text-xs text-muted-foreground">Last {days} days of XP activity</p>
          </div>
        </div>

        {/* Day labels */}
        <div className="grid grid-cols-7 gap-1 text-center mb-0">
          {DAYS_SHORT.map(d => (
            <span key={d} className="text-xs text-muted-foreground">{d}</span>
          ))}
        </div>

        {/* Heatmap grid */}
        <div className="grid grid-cols-7 gap-1">
          {paddedDates.map((date, i) =>
            date === null ? (
              <div key={`pad-${i}`} className="aspect-square rounded-sm" />
            ) : (
              <div
                key={date}
                className={`aspect-square rounded-sm ${intensityClass(getIntensity(date))}`}
                title={date ? `${date}: ${xpByDate[date] || 0} XP` : undefined}
                data-testid={`heatmap-cell-${date}`}
              />
            )
          )}
        </div>

        {/* Legend */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span>Less</span>
            {[0, 1, 2, 3, 4].map(l => (
              <div key={l} className={`w-3 h-3 rounded-sm ${intensityClass(l)}`} />
            ))}
            <span>More</span>
          </div>
          <div className="text-xs text-muted-foreground text-right">
            <span className="font-mono font-semibold text-foreground">{activeDays}</span> active days
            {" · "}
            <span className="font-mono font-semibold text-chart-3">+{totalXP.toLocaleString()}</span> XP
          </div>
        </div>
      </div>
    </Card>
  );
}
