import { type ReactNode, useEffect, useRef } from "react";
import {
  User, Target, BarChart3, Smile, Trophy, Clock, BookOpen, Sparkles,
  Flame, Star, Award, Crown, Zap, Footprints, X, Coins,
  Gamepad2, Wind, Dumbbell, type LucideIcon,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import AvatarDisplay from "@/components/AvatarDisplay";
import HabitCard from "@/components/HabitCard";
import StatsCard from "@/components/StatsCard";
import XPProgressBar from "@/components/XPProgressBar";
import MoodTracker from "@/components/MoodTracker";
import MoodChart from "@/components/MoodChart";
import ReflectionLog from "@/components/ReflectionLog";
import LifeScheduler from "@/components/LifeScheduler";
import AICoach from "@/components/AICoach";
import CreateHabitDialog from "@/components/CreateHabitDialog";
import GamingTracker from "@/components/GamingTracker";
import MoveReminders from "@/components/MoveReminders";
import PeaceOfMind from "@/components/PeaceOfMind";
import WorkoutHub from "@/components/WorkoutHub";
import { WIDGETS_BY_ID } from "@shared/playerSpaceCatalog";
import type { AvatarAppearance } from "@shared/avatarCatalog";

const ICONS: Record<string, LucideIcon> = {
  User, Target, BarChart3, Smile, Trophy, Clock, BookOpen, Sparkles,
  Gamepad2, Footprints, Wind, Dumbbell,
};

export interface WidgetCtx {
  isAuthenticated: boolean;
  avatarAppearance: AvatarAppearance | null;
  avatarName?: string;
  user: any;
  habits: any[];
  habitsWithCompletion: any[];
  completions: any[];
  currentStreak: number;
  currentLevel: number;
  totalXP: number;
  currentLevelXP: number;
  dailyXP: number;
  completedToday: number;
  todayMood: any;
  todayMoodValue?: string;
  recentMoods: any[];
  todayReflection: any;
  recentReflections: any[];
  inRecoveryMode: boolean;
  levelTitle: string;
  onCompleteHabit: (id: string) => void;
  onCreateHabit: (data: any) => void;
  onSaveMood: (data: any) => void;
  onSaveReflection: (data: any) => void;
  onTimerComplete: (xp: number, cat: string) => void;
}

export function deriveAchievements(s: {
  currentLevel: number;
  currentStreak: number;
  totalXP: number;
  completedToday: number;
  moodLogged: boolean;
}) {
  return [
    { id: "first-quest", name: "First Steps", desc: "Complete a quest", icon: Footprints, unlocked: s.completedToday > 0 || s.totalXP > 0 },
    { id: "streak-3", name: "On a Roll", desc: "3-day streak", icon: Flame, unlocked: s.currentStreak >= 3 },
    { id: "streak-7", name: "Week Warrior", desc: "7-day streak", icon: Flame, unlocked: s.currentStreak >= 7 },
    { id: "streak-30", name: "Unstoppable", desc: "30-day streak", icon: Flame, unlocked: s.currentStreak >= 30 },
    { id: "level-5", name: "Rising Star", desc: "Reach level 5", icon: Star, unlocked: s.currentLevel >= 5 },
    { id: "level-10", name: "Seasoned", desc: "Reach level 10", icon: Award, unlocked: s.currentLevel >= 10 },
    { id: "level-25", name: "Elite", desc: "Reach level 25", icon: Crown, unlocked: s.currentLevel >= 25 },
    { id: "xp-1000", name: "Grinder", desc: "Earn 1,000 XP", icon: Zap, unlocked: s.totalXP >= 1000 },
    { id: "xp-10000", name: "Legend", desc: "Earn 10,000 XP", icon: Trophy, unlocked: s.totalXP >= 10000 },
    { id: "mood-check", name: "Self Aware", desc: "Log your mood", icon: Smile, unlocked: s.moodLogged },
  ];
}

export function AchievementGrid({
  achievements,
}: {
  achievements: ReturnType<typeof deriveAchievements>;
}) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
      {achievements.map((a) => {
        const Icon = a.icon;
        return (
          <div
            key={a.id}
            className={`flex flex-col items-center gap-1 rounded-md border p-2 text-center ${a.unlocked ? "border-border bg-card" : "border-dashed border-border opacity-50"}`}
            data-testid={`achievement-${a.id}`}
          >
            <Icon className={`h-5 w-5 ${a.unlocked ? "text-chart-4" : "text-muted-foreground"}`} />
            <span className="text-[11px] font-semibold leading-tight">{a.name}</span>
            <span className="text-[10px] text-muted-foreground leading-tight">{a.desc}</span>
          </div>
        );
      })}
    </div>
  );
}

export function WidgetShell({
  widgetId,
  editing,
  onRemove,
  onMeasure,
  children,
}: {
  widgetId: string;
  editing?: boolean;
  onRemove?: () => void;
  onMeasure?: (widgetId: string, height: number) => void;
  children: ReactNode;
}) {
  const def = WIDGETS_BY_ID[widgetId];
  const Icon = ICONS[def?.icon] ?? Sparkles;
  // Measure the natural (unstretched) content height so the grid cell can be
  // sized to fit it exactly — no internal scrolling.
  const contentRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!onMeasure) return;
    const el = contentRef.current;
    if (!el) return;
    const report = () => onMeasure(widgetId, el.scrollHeight);
    report();
    const ro = new ResizeObserver(report);
    ro.observe(el);
    return () => ro.disconnect();
  }, [widgetId, onMeasure]);

  return (
    <Card className="flex h-full w-full flex-col overflow-hidden ps-glow-ring bg-card/90 backdrop-blur-sm">
      {/* Natural-height wrapper: its scrollHeight drives the grid cell height. */}
      <div ref={contentRef} className="flex flex-col">
        <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
          <div className={`flex items-center gap-2 ${editing ? "widget-drag-handle cursor-move" : ""}`}>
            <Icon className="h-4 w-4 text-primary" />
            <span className="text-sm font-semibold font-display">{def?.name ?? widgetId}</span>
          </div>
          {editing && onRemove && (
            <Button
              size="icon"
              variant="ghost"
              className="h-6 w-6"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={onRemove}
              data-testid={`button-hide-widget-${widgetId}`}
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
        <div className="p-3">{children}</div>
      </div>
    </Card>
  );
}

export function AvatarHero({ ctx }: { ctx: WidgetCtx }) {
  return (
    <Card className="flex flex-wrap items-center gap-4 ps-glow-ring bg-card/85 p-4 backdrop-blur-sm sm:gap-6 sm:p-5">
      <div className="shrink-0">
        <AvatarDisplay appearance={ctx.avatarAppearance || undefined} size="md" />
      </div>
      <div className="min-w-[200px] flex-1 space-y-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-primary" data-testid="text-hero-level">
            Level {ctx.currentLevel} · {ctx.levelTitle}
          </p>
          <h2 className="text-2xl font-bold font-display leading-tight" data-testid="text-hero-name">
            {ctx.avatarName || ctx.user?.firstName || "Hero"}
          </h2>
        </div>
        <XPProgressBar current={ctx.currentLevelXP} max={1000} label="Level Progress" />
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
          <span className="flex items-center gap-1.5 text-sm" data-testid="stat-hero-gold">
            <Coins className="h-4 w-4 text-chart-4" />
            <span className="font-mono font-bold">{ctx.user?.gold || 0}</span>
            <span className="text-xs text-muted-foreground">Gold</span>
          </span>
          <span className="flex items-center gap-1.5 text-sm" data-testid="stat-hero-streak">
            <Flame className="h-4 w-4 text-chart-1" />
            <span className="font-mono font-bold">{ctx.currentStreak}</span>
            <span className="text-xs text-muted-foreground">Day Streak</span>
          </span>
          <span className="flex items-center gap-1.5 text-sm" data-testid="stat-hero-xp">
            <Trophy className="h-4 w-4 text-primary" />
            <span className="font-mono font-bold">{ctx.totalXP.toLocaleString()}</span>
            <span className="text-xs text-muted-foreground">Total XP</span>
          </span>
        </div>
      </div>
    </Card>
  );
}

export function WidgetBody({ id, ctx }: { id: string; ctx: WidgetCtx }) {
  switch (id) {
    case "quests":
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold font-display">Today's Quests</h3>
            <CreateHabitDialog onCreateHabit={ctx.onCreateHabit} />
          </div>
          {ctx.habitsWithCompletion.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No quests yet. Create one to start earning XP.</p>
          ) : (
            <div className="space-y-2">
              {ctx.habitsWithCompletion.map((h: any) => (
                <HabitCard key={h.id} {...h} streak={ctx.currentStreak} questType={h.questType || "daily"} onComplete={ctx.onCompleteHabit} />
              ))}
            </div>
          )}
        </div>
      );

    case "stats":
      return (
        <div className="space-y-3">
          <XPProgressBar current={ctx.dailyXP} max={300} label="Daily XP Goal" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatsCard title="Current Streak" value={`${ctx.currentStreak} days`} icon={Flame} iconColor="text-chart-1" />
            <StatsCard title="Total XP" value={ctx.totalXP.toLocaleString()} icon={Trophy} iconColor="text-primary" />
            <StatsCard title="Completed Today" value={`${ctx.completedToday}/${ctx.habits.length}`} icon={Target} iconColor="text-chart-3" />
          </div>
        </div>
      );

    case "mood":
      return <MoodTracker todayMood={ctx.todayMood} onSaveMood={ctx.onSaveMood} />;

    case "achievements":
      return (
        <AchievementGrid
          achievements={deriveAchievements({
            currentLevel: ctx.currentLevel,
            currentStreak: ctx.currentStreak,
            totalXP: ctx.totalXP,
            completedToday: ctx.completedToday,
            moodLogged: !!ctx.todayMood,
          })}
        />
      );

    case "schedule":
      return <LifeScheduler onTimerComplete={ctx.onTimerComplete} />;

    case "gaming":
      return <GamingTracker onReward={ctx.onTimerComplete} />;

    case "movement":
      return <MoveReminders onReward={ctx.onTimerComplete} />;

    case "peace":
      return <PeaceOfMind onReward={ctx.onTimerComplete} />;

    case "workout":
      return <WorkoutHub onReward={ctx.onTimerComplete} />;

    case "reflection":
      return (
        <ReflectionLog
          todayReflection={ctx.todayReflection}
          recentReflections={ctx.recentReflections}
          onSaveReflection={ctx.onSaveReflection}
        />
      );

    case "coach":
      return (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <AICoach
            habits={ctx.habits}
            completions={ctx.completions}
            streak={ctx.currentStreak}
            mood={ctx.todayMoodValue}
            level={ctx.currentLevel}
            inRecoveryMode={ctx.inRecoveryMode}
            avatarAppearance={ctx.avatarAppearance}
            avatarName={ctx.avatarName}
          />
          <MoodChart moods={ctx.recentMoods} />
        </div>
      );

    default:
      return <p className="text-sm text-muted-foreground">Unknown widget</p>;
  }
}
