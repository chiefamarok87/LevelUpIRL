import { Trophy, Flame, Star, Heart, Target, TrendingUp, X, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

interface DailyRecapProps {
  open: boolean;
  onClose: () => void;
  totalXP: number;
  currentLevel: number;
  currentLevelXP: number;
  streak: number;
  habitsCompleted: number;
  habitsTotal: number;
  dailyXP: number;
  moodLogged: boolean;
  moodType?: string;
  prevLevel?: number;
}

const MOTIVATIONAL = [
  "You showed up. That's the whole game.",
  "Every rep, every habit, every day — it compounds.",
  "Small actions. Big identity. Keep going.",
  "The player who logs in every day always wins.",
  "Progress is invisible until it isn't.",
  "Discipline beats motivation. You proved it today.",
  "You're building the version of yourself you'll thank later.",
];

const MOOD_LABELS: Record<string, string> = {
  great:      "Great",
  happy:      "Happy",
  energized:  "Energized",
  grateful:   "Grateful",
  okay:       "Okay",
  tired:      "Tired",
  frustrated: "Frustrated",
};

export default function DailyRecap({
  open,
  onClose,
  totalXP,
  currentLevel,
  currentLevelXP,
  streak,
  habitsCompleted,
  habitsTotal,
  dailyXP,
  moodLogged,
  moodType,
  prevLevel,
}: DailyRecapProps) {
  const leveledUp = prevLevel !== undefined && currentLevel > prevLevel;
  const completionRate = habitsTotal > 0 ? Math.round((habitsCompleted / habitsTotal) * 100) : 0;
  const quote = MOTIVATIONAL[Math.floor(new Date().getDate()) % MOTIVATIONAL.length];

  const getPerformanceLabel = () => {
    if (completionRate === 100) return { label: "Perfect Day", color: "text-chart-3" };
    if (completionRate >= 75)  return { label: "Strong Day",  color: "text-chart-1" };
    if (completionRate >= 50)  return { label: "Solid Day",   color: "text-chart-2" };
    if (completionRate >= 25)  return { label: "Getting There", color: "text-chart-4" };
    return { label: "Show Up Tomorrow", color: "text-muted-foreground" };
  };

  const performance = getPerformanceLabel();

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md" data-testid="dialog-daily-recap">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display">
            <Trophy className="w-5 h-5 text-chart-4" />
            Daily Recap
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Level up banner */}
          {leveledUp && (
            <div className="rounded-md bg-chart-2/10 border border-chart-2/30 p-3 text-center">
              <p className="font-display font-bold text-chart-2 text-lg">
                LEVEL UP!
              </p>
              <p className="text-sm text-muted-foreground">
                You reached Level {currentLevel}
              </p>
            </div>
          )}

          {/* Performance */}
          <div className="text-center py-2">
            <p className={`text-2xl font-bold font-display ${performance.color}`}>
              {performance.label}
            </p>
            <p className="text-sm text-muted-foreground mt-1 italic">{quote}</p>
          </div>

          {/* Stats grid */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-md bg-muted/40 p-3 text-center">
              <div className="flex items-center justify-center gap-1 mb-1">
                <Zap className="w-4 h-4 text-chart-3" />
                <span className="text-xs text-muted-foreground">XP Today</span>
              </div>
              <p className="font-mono font-bold text-xl text-chart-3">+{dailyXP}</p>
            </div>

            <div className="rounded-md bg-muted/40 p-3 text-center">
              <div className="flex items-center justify-center gap-1 mb-1">
                <Target className="w-4 h-4 text-primary" />
                <span className="text-xs text-muted-foreground">Quests</span>
              </div>
              <p className="font-mono font-bold text-xl">
                <span className="text-primary">{habitsCompleted}</span>
                <span className="text-muted-foreground text-base">/{habitsTotal}</span>
              </p>
            </div>

            <div className="rounded-md bg-muted/40 p-3 text-center">
              <div className="flex items-center justify-center gap-1 mb-1">
                <Flame className="w-4 h-4 text-orange-500" />
                <span className="text-xs text-muted-foreground">Streak</span>
              </div>
              <p className="font-mono font-bold text-xl">{streak} <span className="text-sm text-muted-foreground">days</span></p>
            </div>

            <div className="rounded-md bg-muted/40 p-3 text-center">
              <div className="flex items-center justify-center gap-1 mb-1">
                <TrendingUp className="w-4 h-4 text-chart-1" />
                <span className="text-xs text-muted-foreground">Total XP</span>
              </div>
              <p className="font-mono font-bold text-xl text-chart-1">{totalXP.toLocaleString()}</p>
            </div>
          </div>

          {/* Level progress bar */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Level {currentLevel}</span>
              <span className="font-mono">{currentLevelXP} / 1000 XP</span>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-chart-1 to-chart-2 rounded-full transition-all duration-700"
                style={{ width: `${(currentLevelXP / 1000) * 100}%` }}
              />
            </div>
          </div>

          {/* Mood */}
          {moodLogged && moodType && (
            <div className="flex items-center gap-2 rounded-md bg-muted/40 p-3">
              <Heart className="w-4 h-4 text-chart-5 flex-shrink-0" />
              <span className="text-sm">Mood logged: </span>
              <Badge variant="secondary">{MOOD_LABELS[moodType] || moodType}</Badge>
            </div>
          )}

          {!moodLogged && (
            <div className="flex items-center gap-2 rounded-md bg-muted/20 p-3">
              <Heart className="w-4 h-4 text-muted-foreground flex-shrink-0" />
              <span className="text-sm text-muted-foreground">Log your mood to earn +20 XP</span>
            </div>
          )}

          <Button className="w-full" onClick={onClose} data-testid="button-close-recap">
            Keep Going
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
