import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { TrendingUp } from "lucide-react";

const moodColors: Record<string, string> = {
  calm: "bg-blue-500",
  focused: "bg-purple-500",
  happy: "bg-yellow-500",
  motivated: "bg-green-500",
  stressed: "bg-orange-500",
  tired: "bg-gray-500",
  frustrated: "bg-red-500",
};

export default function MoodChart() {
  const { data: recentMoods = [] } = useQuery<any[]>({
    queryKey: ['/api/moods/recent/7'],
  });

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { weekday: 'short' });
  };

  if (!Array.isArray(recentMoods) || recentMoods.length === 0) {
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
          {[...recentMoods].reverse().map((mood) => (
            <div key={mood.id} className="flex items-center gap-3">
              <span className="text-xs text-muted-foreground w-12">{formatDate(mood.moodDate)}</span>
              <div className="flex-1 h-8 rounded-lg bg-muted/50 overflow-hidden">
                <div
                  className={`h-full ${moodColors[mood.mood] || 'bg-gray-400'} flex items-center px-3`}
                  style={{ width: '100%' }}
                >
                  <span className="text-xs font-medium text-white capitalize">{mood.mood}</span>
                </div>
              </div>
              {mood.emotionalXP > 0 && (
                <span className="text-xs font-mono text-chart-3">+{mood.emotionalXP} XP</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
