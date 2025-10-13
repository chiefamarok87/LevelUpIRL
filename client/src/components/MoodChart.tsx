import { TrendingUp } from "lucide-react";
import { Card } from "@/components/ui/card";

const moodColors: Record<string, string> = {
  great: "bg-green-500",
  happy: "bg-green-400",
  energized: "bg-yellow-500",
  grateful: "bg-pink-500",
  okay: "bg-blue-500",
  tired: "bg-gray-500",
  frustrated: "bg-red-500",
};

interface MoodChartProps {
  moods: any[];
}

export default function MoodChart({ moods }: MoodChartProps) {
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { weekday: 'short' });
  };

  if (!Array.isArray(moods) || moods.length === 0) {
    return null;
  }

  return (
    <Card className="p-6">
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
            <TrendingUp className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h3 className="text-lg font-semibold">Mood Timeline</h3>
            <p className="text-sm text-muted-foreground">Last 7 days</p>
          </div>
        </div>

        <div className="space-y-2">
          {[...moods].reverse().map((mood) => (
            <div key={mood.id} className="flex items-center gap-3">
              <span className="text-xs text-muted-foreground w-12">{formatDate(mood.moodDate)}</span>
              <div className="flex-1 h-8 rounded-lg bg-muted/50 overflow-hidden">
                <div
                  className={`h-full ${moodColors[mood.mood] || 'bg-gray-500'} flex items-center px-3`}
                  style={{ width: `${(mood.emotionalXP / 30) * 100}%` }}
                >
                  <span className="text-xs font-medium text-white capitalize">{mood.mood}</span>
                </div>
              </div>
              <span className="text-xs font-mono text-muted-foreground w-12">+{mood.emotionalXP}XP</span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
