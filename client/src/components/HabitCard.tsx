import { Check, Target, Flame, Dumbbell, Brain, Gamepad2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";

interface HabitCardProps {
  id: string;
  title: string;
  xpValue: number;
  icon?: string;
  streak?: number;
  completed?: boolean;
  onComplete?: (id: string) => void;
}

const iconMap = {
  workout: Dumbbell,
  meditation: Brain,
  gaming: Gamepad2,
  target: Target,
};

export default function HabitCard({
  id,
  title,
  xpValue,
  icon = "target",
  streak = 0,
  completed = false,
  onComplete,
}: HabitCardProps) {
  const [isCompleted, setIsCompleted] = useState(completed);
  const IconComponent = iconMap[icon as keyof typeof iconMap] || Target;

  const handleComplete = () => {
    setIsCompleted(!isCompleted);
    onComplete?.(id);
    console.log(`Habit ${id} ${!isCompleted ? 'completed' : 'uncompleted'}`);
  };

  return (
    <Card className={`p-4 transition-all hover-elevate ${isCompleted ? 'opacity-60' : ''}`}>
      <div className="flex items-center gap-4">
        <div className="flex-shrink-0">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${isCompleted ? 'bg-chart-3/20' : 'bg-primary/10'}`}>
            <IconComponent className={`w-6 h-6 ${isCompleted ? 'text-chart-3' : 'text-primary'}`} />
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <h3 className={`font-medium text-lg ${isCompleted ? 'line-through' : ''}`}>{title}</h3>
          <div className="flex items-center gap-2 mt-1">
            <span className="font-mono text-sm text-chart-3 font-semibold">+{xpValue} XP</span>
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
          className={isCompleted ? "bg-chart-3 hover:bg-chart-3/90 border-chart-3" : ""}
          data-testid={`button-complete-${id}`}
        >
          <Check className="w-5 h-5" />
        </Button>
      </div>
    </Card>
  );
}
