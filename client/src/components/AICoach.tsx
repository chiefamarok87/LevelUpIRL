import { useState } from "react";
import { Bot, Sword, Shield, Star, Zap, RefreshCw, Flame, Target, UserCircle2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import AvatarDisplay from "@/components/AvatarDisplay";
import { type AvatarAppearance } from "@shared/avatarCatalog";

// Portrait: clips the SVG avatar to show just the head area.
// size="sm" renders at 84px wide (viewBox 0 0 200 340 → scale 0.42).
// Head center is at (100, 58) in viewBox → (~42px, ~24px) rendered.
// Shift so the head sits centered in the 48px circle.
function AvatarPortrait({ appearance }: { appearance: AvatarAppearance }) {
  return (
    <div className="w-12 h-12 rounded-full border border-border bg-muted/40 overflow-hidden shrink-0 flex items-center justify-center">
      <div style={{ marginTop: -2, marginLeft: -18, pointerEvents: "none" }}>
        <AvatarDisplay appearance={appearance} size="sm" />
      </div>
    </div>
  );
}

type QuestType = "daily" | "side" | "boss";

interface Habit {
  id: string;
  title: string;
  xpValue: number;
  questType?: QuestType;
}

interface Completion {
  habitId: string;
}

interface AICoachProps {
  habits: Habit[];
  completions: Completion[];
  streak: number;
  mood?: string;
  level: number;
  inRecoveryMode?: boolean;
  avatarAppearance?: AvatarAppearance | null;
  avatarName?: string;
}

interface Recommendation {
  type: "priority" | "streak" | "small-win" | "challenge" | "rest";
  title: string;
  description: string;
  icon: typeof Sword;
  color: string;
}

function buildRecommendations(
  habits: Habit[],
  completions: Completion[],
  streak: number,
  mood: string | undefined,
  level: number,
  inRecoveryMode: boolean,
): Recommendation[] {
  const completedIds = new Set(completions.map(c => c.habitId));
  const remaining = habits.filter(h => !completedIds.has(h.id));
  const bossQuests = remaining.filter(h => h.questType === "boss");
  const sideQuests = remaining.filter(h => h.questType === "side");
  const dailyQuests = remaining.filter(h => h.questType === "daily");

  const recs: Recommendation[] = [];

  if (inRecoveryMode) {
    recs.push({
      type: "streak",
      title: "Protect your streak — NOW",
      description: `Your ${streak}-day streak is in danger! Complete at least one quest today to save it.`,
      icon: Flame,
      color: "text-chart-4",
    });
  } else if (streak >= 7) {
    recs.push({
      type: "streak",
      title: `Defend your ${streak}-day streak`,
      description: "You've got real momentum. Don't let today be the day you break the chain.",
      icon: Flame,
      color: "text-orange-500",
    });
  }

  if (bossQuests.length > 0) {
    recs.push({
      type: "challenge",
      title: `Boss Battle: "${bossQuests[0].title}"`,
      description: `+${Math.floor(bossQuests[0].xpValue * 1.5)} XP waiting. This is your hardest quest — tackle it while your energy is high.`,
      icon: Sword,
      color: "text-chart-4",
    });
  }

  if (mood === "tired" || mood === "frustrated") {
    recs.push({
      type: "small-win",
      title: "Low-effort win",
      description: dailyQuests.length > 0
        ? `Start small: "${dailyQuests[0].title}". Momentum beats motivation.`
        : "Even a 5-minute effort counts. Pick your easiest quest and just begin.",
      icon: Star,
      color: "text-chart-3",
    });
  } else if (mood === "energized" || mood === "great") {
    if (sideQuests.length > 0) {
      recs.push({
        type: "challenge",
        title: "High energy? Go for the Side Quest",
        description: `"${sideQuests[0].title}" earns +${Math.floor(sideQuests[0].xpValue * 1.2)} XP. Your energy is a resource — use it.`,
        icon: Shield,
        color: "text-chart-2",
      });
    }
  }

  const highestXPHabit = remaining.sort((a, b) => b.xpValue - a.xpValue)[0];
  if (highestXPHabit && recs.findIndex(r => r.title.includes(highestXPHabit.title)) === -1) {
    const mult = highestXPHabit.questType === "boss" ? 1.5 : highestXPHabit.questType === "side" ? 1.2 : 1;
    recs.push({
      type: "priority",
      title: `Highest yield: "${highestXPHabit.title}"`,
      description: `+${Math.floor(highestXPHabit.xpValue * mult)} XP — the best return on your time right now.`,
      icon: Target,
      color: "text-chart-1",
    });
  }

  if (level % 5 === 4) {
    recs.push({
      type: "challenge",
      title: "One level away from a milestone",
      description: `You're almost at Level ${level + 1}. Push hard today and cross the threshold.`,
      icon: Zap,
      color: "text-chart-2",
    });
  }

  if (remaining.length === 0) {
    recs.push({
      type: "rest",
      title: "Quest board cleared",
      description: "You completed every quest today. Rest is part of the grind — you've earned it.",
      icon: Star,
      color: "text-chart-3",
    });
  }

  return recs.slice(0, 3);
}

export default function AICoach({
  habits,
  completions,
  streak,
  mood,
  level,
  inRecoveryMode = false,
  avatarAppearance,
  avatarName,
}: AICoachProps) {
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [generated, setGenerated] = useState(false);

  const generate = () => {
    const recs = buildRecommendations(habits, completions, streak, mood, level, inRecoveryMode);
    setRecommendations(recs);
    setGenerated(true);
  };

  const coachName = avatarName ? `${avatarName}` : "AI Coach";
  const coachSubtitle = avatarName ? "Your personal guide & avatar coach" : "Personalized daily recommendations";

  return (
    <Card className="p-5" data-testid="card-ai-coach">
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            {/* Avatar portrait or fallback icon */}
            {avatarAppearance ? (
              <AvatarPortrait appearance={avatarAppearance} />
            ) : (
              <div className="w-10 h-10 rounded-lg bg-chart-2/15 flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5 text-chart-2" />
              </div>
            )}
            <div>
              <h3 className="font-semibold text-base">{coachName}</h3>
              <p className="text-xs text-muted-foreground">{coachSubtitle}</p>
            </div>
          </div>
          <Button
            size="icon"
            variant="ghost"
            onClick={generate}
            data-testid="button-generate-coach"
          >
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>

        {/* Avatar intro callout */}
        {avatarAppearance && !generated && (
          <div className="flex items-start gap-3 bg-muted/30 rounded-md p-3">
            <div className="shrink-0 mt-0.5">
              <AvatarDisplay appearance={avatarAppearance} size="sm" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium">
                {avatarName ? `${avatarName} is ready to guide you` : "Your avatar is ready"}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                Hit the button to get your personalized game plan — based on your quests, streak, and mood.
              </p>
            </div>
          </div>
        )}

        {!generated ? (
          <div className="text-center py-2">
            {!avatarAppearance && (
              <p className="text-sm text-muted-foreground mb-3">
                Get a personalized game plan based on your quests, streak, and mood.
              </p>
            )}
            <Button onClick={generate} className="gap-2" data-testid="button-generate-daily">
              {avatarAppearance ? <UserCircle2 className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              {avatarAppearance ? `Ask ${avatarName || "Your Avatar"}` : "Generate My Daily Plan"}
            </Button>
          </div>
        ) : recommendations.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-2">
            Nothing to recommend right now. Create some quests to get started!
          </p>
        ) : (
          <div className="space-y-3">
            {/* Speech bubble header when avatar is active */}
            {avatarAppearance && (
              <p className="text-xs text-muted-foreground italic px-1">
                {avatarName || "Your avatar"} says:
              </p>
            )}
            {recommendations.map((rec, i) => {
              const Icon = rec.icon;
              return (
                <div
                  key={i}
                  className="flex gap-3 rounded-md bg-muted/30 p-3"
                  data-testid={`coach-rec-${i}`}
                >
                  <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${rec.color}`} />
                  <div className="min-w-0">
                    <p className="text-sm font-medium leading-tight">{rec.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{rec.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Card>
  );
}
