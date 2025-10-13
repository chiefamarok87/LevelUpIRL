import { useState, useEffect } from "react";
import { Smile, Frown, Meh, Zap, Brain, Coffee, AlertCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const moods = [
  { value: "calm", label: "Calm", icon: Brain, color: "text-blue-500", xp: 10 },
  { value: "focused", label: "Focused", icon: Zap, color: "text-purple-500", xp: 10 },
  { value: "happy", label: "Happy", icon: Smile, color: "text-yellow-500", xp: 15 },
  { value: "motivated", label: "Motivated", icon: Coffee, color: "text-green-500", xp: 15 },
  { value: "stressed", label: "Stressed", icon: AlertCircle, color: "text-orange-500", xp: 0 },
  { value: "tired", label: "Tired", icon: Meh, color: "text-gray-500", xp: 0 },
  { value: "frustrated", label: "Frustrated", icon: Frown, color: "text-red-500", xp: 0 },
];

export default function MoodTracker() {
  const { toast } = useToast();
  const today = new Date().toISOString().split('T')[0];
  const [selectedMood, setSelectedMood] = useState<string>("");

  const { data: todayMood } = useQuery<any>({
    queryKey: ['/api/moods', today],
  });

  useEffect(() => {
    if (todayMood) {
      setSelectedMood(todayMood.mood);
    }
  }, [todayMood]);

  const saveMoodMutation = useMutation({
    mutationFn: async (moodValue: string) => {
      const mood = moods.find(m => m.value === moodValue);
      const res = await apiRequest('POST', '/api/moods', {
        mood: moodValue,
        emotionalXP: mood?.xp || 0,
        moodDate: today,
      });
      return res.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['/api/moods', today] });
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      
      const mood = moods.find(m => m.value === data.mood);
      if (mood && mood.xp > 0) {
        toast({
          title: "Mood saved!",
          description: `+${mood.xp} Emotional XP for positive vibes!`,
        });
      } else {
        toast({
          title: "Mood saved",
          description: "We're here for you. Keep going! 💪",
        });
      }
    },
  });

  const handleMoodSelect = (moodValue: string) => {
    setSelectedMood(moodValue);
    saveMoodMutation.mutate(moodValue);
  };

  return (
    <Card className="p-6">
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold mb-1">How are you feeling today?</h3>
          <p className="text-sm text-muted-foreground">Positive moods earn bonus XP!</p>
        </div>
        
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {moods.map((mood) => {
            const Icon = mood.icon;
            const isSelected = selectedMood === mood.value;
            
            return (
              <Button
                key={mood.value}
                variant={isSelected ? "default" : "outline"}
                className={`h-auto flex-col gap-2 py-4 ${isSelected ? 'ring-2 ring-primary' : ''}`}
                onClick={() => handleMoodSelect(mood.value)}
                data-testid={`button-mood-${mood.value}`}
              >
                <Icon className={`w-6 h-6 ${isSelected ? 'text-primary-foreground' : mood.color}`} />
                <span className="text-sm">{mood.label}</span>
                {mood.xp > 0 && (
                  <Badge variant="secondary" className="text-xs">
                    +{mood.xp} XP
                  </Badge>
                )}
              </Button>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
