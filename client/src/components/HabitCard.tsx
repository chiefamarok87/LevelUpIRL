import { Check, Target, Flame, Dumbbell, Brain, Gamepad2, Sword, Shield, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useState, useEffect, useRef } from "react";

type QuestType = "daily" | "side" | "boss";

interface HabitCardProps {
  id: string;
  title: string;
  xpValue: number;
  icon?: string;
  streak?: number;
  completed?: boolean;
  questType?: QuestType;
  onComplete?: (id: string) => void;
}

const iconMap = {
  workout: Dumbbell,
  meditation: Brain,
  gaming: Gamepad2,
  target: Target,
};

const QUEST_CONFIG: Record<QuestType, { label: string; multiplier: number; color: string; icon: typeof Sword }> = {
  daily:  { label: "Daily Quest", multiplier: 1,   color: "bg-chart-1/15 text-chart-1 border-chart-1/30",  icon: Star  },
  side:   { label: "Side Quest",  multiplier: 1.2, color: "bg-chart-2/15 text-chart-2 border-chart-2/30",  icon: Shield },
  boss:   { label: "Boss Battle", multiplier: 1.5, color: "bg-chart-4/15 text-chart-4 border-chart-4/30",  icon: Sword  },
};

interface XPFloat {
  id: number;
  amount: number;
}

export default function HabitCard({
  id,
  title,
  xpValue,
  icon = "target",
  streak = 0,
  completed = false,
  questType = "daily",
  onComplete,
}: HabitCardProps) {
  const [isCompleted, setIsCompleted] = useState(completed);
  const [xpFloats, setXpFloats] = useState<XPFloat[]>([]);
  const floatCounter = useRef(0);

  // Keep local state in sync with prop changes (e.g. on data refresh)
  useEffect(() => {
    setIsCompleted(completed);
  }, [completed]);

  const IconComponent = iconMap[icon as keyof typeof iconMap] || Target;
  const quest = QUEST_CONFIG[questType] || QUEST_CONFIG.daily;
  const QuestIcon = quest.icon;
  const actualXP = Math.floor(xpValue * quest.multiplier);

  const handleComplete = () => {
    if (isCompleted) {
      setIsCompleted(false);
      onComplete?.(id);
      return;
    }

    // Trigger floating XP animation
    const floatId = ++floatCounter.current;
    setXpFloats(prev => [...prev, { id: floatId, amount: actualXP }]);
    setTimeout(() => {
      setXpFloats(prev => prev.filter(f => f.id !== floatId));
    }, 1200);

    setIsCompleted(true);
    onComplete?.(id);
  };

  return (
    <Card
      className={`p-4 transition-all hover-elevate relative overflow-visible ${isCompleted ? 'opacity-60' : ''}`}
      data-testid={`card-habit-${id}`}
    >
      {/* Floating XP animations */}
      {xpFloats.map(float => (
        <div
          key={float.id}
          className="xp-float absolute right-4 top-2 font-mono font-bold text-chart-3 text-sm pointer-events-none z-10"
        >
          +{float.amount} XP
        </div>
      ))}

      <div className="flex items-center gap-4">
        <div className="flex-shrink-0">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${isCompleted ? 'bg-chart-3/20' : 'bg-primary/10'}`}>
            <IconComponent className={`w-6 h-6 ${isCompleted ? 'text-chart-3' : 'text-primary'}`} />
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <h3 className={`font-medium text-base ${isCompleted ? 'line-through text-muted-foreground' : ''}`}>
            {title}
          </h3>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <Badge
              variant="outline"
              className={`text-xs gap-1 ${quest.color}`}
              data-testid={`badge-quest-${id}`}
            >
              <QuestIcon className="w-3 h-3" />
              {quest.label}
              {quest.multiplier > 1 && <span className="opacity-70">×{quest.multiplier}</span>}
            </Badge>
            <span className="font-mono text-sm text-chart-3 font-semibold" data-testid={`text-xp-${id}`}>
              +{actualXP} XP
            </span>
            {streak > 0 && (
              <Badge variant="secondary" className="text-xs gap-1">
                <Flame className="w-3 h-3 text-orange-500" />
                {streak}
              </Badge>
            )}
          </div>
        </div>

        <Button
          size="icon"
          variant={isCompleted ? "default" : "outline"}
          onClick={handleComplete}
          className={isCompleted ? "bg-chart-3 border-chart-3" : ""}
          data-testid={`button-complete-${id}`}
        >
          <Check className="w-5 h-5" />
        </Button>
      </div>
    </Card>
  );
}
