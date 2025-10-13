import { useState, useEffect } from "react";
import { Flame, Trophy, Target, LogOut } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import Header from "@/components/Header";
import LevelDisplay from "@/components/LevelDisplay";
import XPProgressBar from "@/components/XPProgressBar";
import HabitCard from "@/components/HabitCard";
import DailyQuote from "@/components/DailyQuote";
import StatsCard from "@/components/StatsCard";
import CreateHabitDialog from "@/components/CreateHabitDialog";
import MoodTracker from "@/components/MoodTracker";
import ReflectionLog from "@/components/ReflectionLog";
import MoodChart from "@/components/MoodChart";
import SupportSection from "@/components/SupportSection";
import { Button } from "@/components/ui/button";

export default function Home() {
  const { toast } = useToast();
  const { user } = useAuth();
  const today = new Date().toISOString().split('T')[0];

  // Check streak on mount
  const checkStreakMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/streak/check');
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
    },
  });

  useEffect(() => {
    checkStreakMutation.mutate();
  }, []);

  // Fetch habits
  const { data: habits = [] } = useQuery<any[]>({
    queryKey: ['/api/habits'],
  });

  // Fetch today's completions
  const { data: completions = [] } = useQuery<any[]>({
    queryKey: ['/api/completions', today],
  });

  // Create habit mutation
  const createHabitMutation = useMutation({
    mutationFn: async (habitData: { title: string; xpValue: number; icon: string }) => {
      const res = await apiRequest('POST', '/api/habits', habitData);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/habits'] });
      toast({
        title: "Habit created!",
        description: "Start earning XP by completing it daily.",
      });
    },
  });

  // Complete habit mutation
  const completeHabitMutation = useMutation({
    mutationFn: async ({ habitId, xpValue, isCompleted }: { habitId: string; xpValue: number; isCompleted: boolean }) => {
      if (isCompleted) {
        // Delete completion
        await apiRequest('DELETE', `/api/completions/${habitId}/${today}`);
      } else {
        // Create completion
        const res = await apiRequest('POST', '/api/completions', {
          habitId,
          completedDate: today,
          xpEarned: xpValue,
        });
        return res.json();
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/completions', today] });
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
    },
  });

  const handleCompleteHabit = (id: string) => {
    const habit = habits.find((h: any) => h.id === id);
    if (!habit) return;

    const isCompleted = completions.some((c: any) => c.habitId === id);
    completeHabitMutation.mutate({
      habitId: id,
      xpValue: habit.xpValue,
      isCompleted,
    });
  };

  // Calculate stats
  const completedToday = completions.length;
  const dailyXP = completions.reduce((sum: number, c: any) => sum + c.xpEarned, 0);
  const dailyGoal = 300;
  
  const totalXP = user?.totalXP || 0;
  const currentLevel = user?.currentLevel || 1;
  const currentStreak = user?.currentStreak || 0;
  
  // Calculate XP for current level
  const xpForNextLevel = 1000;
  const currentLevelXP = totalXP % 1000;

  const habitsWithCompletion = habits.map((habit: any) => ({
    ...habit,
    completed: completions.some((c: any) => c.habitId === habit.id),
  }));

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container mx-auto px-4 md:px-6 lg:px-8 py-8 space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold font-display">Welcome back, {user?.firstName || 'Hero'}!</h1>
            <p className="text-muted-foreground">Let's level up your day 🚀</p>
          </div>
          <Button
            variant="outline"
            onClick={() => window.location.href = '/api/logout'}
            data-testid="button-logout"
            className="gap-2"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-3xl font-bold font-display">Today's Habits</h2>
              <CreateHabitDialog onCreateHabit={(data) => createHabitMutation.mutate(data)} />
            </div>

            {habitsWithCompletion.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <p>No habits yet. Create your first habit to start earning XP!</p>
              </div>
            ) : (
              <div className="space-y-4">
                {habitsWithCompletion.map((habit: any) => (
                  <HabitCard
                    key={habit.id}
                    {...habit}
                    streak={currentStreak}
                    onComplete={handleCompleteHabit}
                  />
                ))}
              </div>
            )}

            <MoodTracker />
            <ReflectionLog />
            <DailyQuote />
            <SupportSection />
          </div>

          <div className="space-y-6">
            <div className="flex justify-center">
              <LevelDisplay
                currentXP={currentLevelXP}
                xpForNextLevel={xpForNextLevel}
                level={currentLevel}
              />
            </div>

            <div className="space-y-4">
              <XPProgressBar
                current={dailyXP}
                max={dailyGoal}
                label="Daily XP Goal"
              />
            </div>

            <div className="grid grid-cols-1 gap-4">
              <StatsCard
                title="Current Streak"
                value={`${currentStreak} days`}
                icon={Flame}
                iconColor="text-orange-500"
              />
              <StatsCard
                title="Total XP"
                value={totalXP.toLocaleString()}
                icon={Trophy}
                iconColor="text-primary"
              />
              <StatsCard
                title="Completed Today"
                value={`${completedToday}/${habits.length}`}
                icon={Target}
                iconColor="text-chart-3"
              />
            </div>

            <MoodChart />
          </div>
        </div>
      </main>
    </div>
  );
}
