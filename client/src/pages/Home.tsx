import { useEffect } from "react";
import { Flame, Trophy, Target, LogOut } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useUserData } from "@/hooks/useUserData";
import { useHabits } from "@/hooks/useHabits";
import { useCompletions } from "@/hooks/useCompletions";
import { useRecentMoods, useMood } from "@/hooks/useMoods";
import { useRecentReflections, useReflection } from "@/hooks/useReflections";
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
import GamingScheduler from "@/components/GamingScheduler";
import SupportSection from "@/components/SupportSection";
import { Button } from "@/components/ui/button";

export default function Home() {
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const today = new Date().toISOString().split('T')[0];

  const { user, checkStreak, refreshGuestUser } = useUserData();
  const { habits, createHabit } = useHabits();
  const { completions, completeHabit } = useCompletions(today, refreshGuestUser);
  
  // Mood data - centralized here
  const { moods: recentMoods, refresh: refreshRecentMoods } = useRecentMoods();
  const { mood: todayMood, saveMood } = useMood(today, refreshGuestUser, refreshRecentMoods);
  
  // Reflection data - centralized here
  const { reflections: recentReflections, refresh: refreshRecentReflections } = useRecentReflections();
  const { reflection: todayReflection, saveReflection } = useReflection(today, refreshRecentReflections);

  // Check streak on mount
  useEffect(() => {
    checkStreak();
  }, []);

  const handleCompleteHabit = (id: string) => {
    const habit = habits.find((h: any) => h.id === id);
    if (!habit) return;

    const isCompleted = completions.some((c: any) => c.habitId === id);
    completeHabit({
      habitId: id,
      xpValue: habit.xpValue,
      isCompleted,
    });
  };

  const handleCreateHabit = (data: { title: string; xpValue: number; icon: string }) => {
    createHabit(data);
    toast({
      title: "Habit created!",
      description: "Start earning XP by completing it daily.",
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
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold font-display">
              Welcome back, {user?.firstName || 'Hero'}!
              {!isAuthenticated && <span className="text-muted-foreground text-base ml-2">(Guest Mode)</span>}
            </h1>
            <p className="text-muted-foreground">Let's level up your day 🚀</p>
          </div>
          {isAuthenticated ? (
            <Button
              variant="outline"
              onClick={() => window.location.href = '/api/logout'}
              data-testid="button-logout"
              className="gap-2"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </Button>
          ) : (
            <Button
              onClick={() => window.location.href = '/api/login'}
              data-testid="button-login"
              className="gap-2"
            >
              <Trophy className="w-4 h-4" />
              Login to Save Progress
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-3xl font-bold font-display">Today's Habits</h2>
              <CreateHabitDialog onCreateHabit={handleCreateHabit} />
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

            <GamingScheduler />
            <MoodTracker 
              todayMood={todayMood}
              onSaveMood={saveMood}
            />
            <ReflectionLog 
              todayReflection={todayReflection}
              recentReflections={recentReflections}
              onSaveReflection={saveReflection}
            />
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

            <MoodChart moods={recentMoods} />
          </div>
        </div>
      </main>
    </div>
  );
}
