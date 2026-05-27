import { useState, useEffect } from "react";
import { Smile, Frown, Meh, Heart, Zap, PartyPopper, CloudRain } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

// Every mood earns the same XP — all feelings are valid and worth acknowledging
const MOOD_XP = 20;
const moods = [
  { value: "great",      label: "Great",      icon: PartyPopper, color: "text-green-500",  xp: MOOD_XP },
  { value: "happy",      label: "Happy",      icon: Smile,       color: "text-green-400",  xp: MOOD_XP },
  { value: "energized",  label: "Energized",  icon: Zap,         color: "text-yellow-500", xp: MOOD_XP },
  { value: "grateful",   label: "Grateful",   icon: Heart,       color: "text-pink-500",   xp: MOOD_XP },
  { value: "okay",       label: "Okay",       icon: Meh,         color: "text-blue-500",   xp: MOOD_XP },
  { value: "tired",      label: "Tired",      icon: CloudRain,   color: "text-gray-400",   xp: MOOD_XP },
  { value: "frustrated", label: "Frustrated", icon: Frown,       color: "text-orange-400", xp: MOOD_XP },
];

interface MoodTrackerProps {
  todayMood: any;
  onSaveMood: (data: { mood: string; emotionalXP: number; moodDate: string }) => void;
}

export default function MoodTracker({ todayMood, onSaveMood }: MoodTrackerProps) {
  const { toast } = useToast();
  const today = new Date().toISOString().split('T')[0];
  const [selectedMood, setSelectedMood] = useState<string>("");

  useEffect(() => {
    if (todayMood) {
      setSelectedMood(todayMood.mood);
    }
  }, [todayMood]);

  const handleMoodSelect = async (moodValue: string) => {
    const mood = moods.find(m => m.value === moodValue);
    if (!mood) return;

    setSelectedMood(moodValue);
    onSaveMood({
      mood: moodValue,
      emotionalXP: mood.xp,
      moodDate: today,
    });

    toast({
      title: "Mood saved!",
      description: `You earned ${mood.xp} emotional XP! 🌟`,
    });
  };

  return (
    <Card className="p-6">
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-chart-3/20 flex items-center justify-center">
            <Heart className="w-5 h-5 text-chart-3" />
          </div>
          <div>
            <h3 className="text-lg font-semibold">How are you feeling today?</h3>
            <p className="text-sm text-muted-foreground">Track your mood & earn emotional XP</p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {moods.map((mood) => {
            const Icon = mood.icon;
            const isSelected = selectedMood === mood.value;
            return (
              <Button
                key={mood.value}
                variant={isSelected ? "default" : "outline"}
                className="h-auto py-3 flex-col gap-2"
                onClick={() => handleMoodSelect(mood.value)}
                data-testid={`button-mood-${mood.value}`}
              >
                <Icon className={`w-6 h-6 ${isSelected ? '' : mood.color}`} />
                <span className="text-sm">{mood.label}</span>
                <span className="text-xs opacity-70">+{mood.xp}XP</span>
              </Button>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
