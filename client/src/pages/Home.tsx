import { useEffect, useState, useRef } from "react";
import { Flame, Trophy, Target, LogOut, Users, CalendarDays } from "lucide-react";
import { Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useUserData } from "@/hooks/useUserData";
import { useHabits } from "@/hooks/useHabits";
import { useCompletions } from "@/hooks/useCompletions";
import { useRecentMoods, useMood } from "@/hooks/useMoods";
import { useRecentReflections, useReflection } from "@/hooks/useReflections";
import { apiRequest, queryClient } from "@/lib/queryClient";
import * as guestStorage from "@/lib/guestStorage";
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
import LifeScheduler from "@/components/LifeScheduler";
import SupportSection from "@/components/SupportSection";
import DailyRecap from "@/components/DailyRecap";
import AICoach from "@/components/AICoach";
import AvatarDisplay, { type AvatarAppearance } from "@/components/AvatarDisplay";
import RecoveryBanner from "@/components/RecoveryBanner";
import AnalyticsHeatmap from "@/components/AnalyticsHeatmap";
import { Button } from "@/components/ui/button";

type QuestType = "daily" | "side" | "boss";
const XP_MULT: Record<QuestType, number> = { daily: 1, side: 1.2, boss: 1.5 };

export default function Home() {
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const today = new Date().toISOString().split('T')[0];

  const { user, inRecoveryMode, checkStreak, refreshGuestUser } = useUserData();
  const { habits, createHabit } = useHabits();
  const { completions, completeHabit } = useCompletions(today, refreshGuestUser);

  const { moods: recentMoods, refresh: refreshRecentMoods } = useRecentMoods();
  const { mood: todayMood, saveMood } = useMood(today, refreshGuestUser, refreshRecentMoods);

  const { reflections: recentReflections, refresh: refreshRecentReflections } = useRecentReflections();
  const { reflection: todayReflection, saveReflection } = useReflection(today, refreshRecentReflections);

  const [showRecap, setShowRecap] = useState(false);
  const prevLevelRef = useRef<number>(user?.currentLevel || 1);

  // Completion history for heatmap
  const { data: authHistory = [] } = useQuery<any[]>({
    queryKey: ['/api/completions/history/28'],
    enabled: isAuthenticated,
  });

  // Avatar config
  const { data: authAvatar } = useQuery<any>({
    queryKey: ['/api/avatar/config'],
    enabled: isAuthenticated,
  });
  const { data: shopItems = [] } = useQuery<any[]>({
    queryKey: ['/api/avatar/shop'],
    enabled: isAuthenticated,
  });
  const guestAvatar = !isAuthenticated ? guestStorage.getGuestAvatarConfig() : null;
  const rawAvatar = isAuthenticated ? authAvatar : guestAvatar;

  const avatarAppearance: AvatarAppearance | null = rawAvatar ? (() => {
    const findItem = (id: string | null) => shopItems.find((i: any) => i.id === id);
    return {
      skinTone: rawAvatar.skinTone,
      hairStyle: rawAvatar.hairStyle,
      hairColor: rawAvatar.hairColor,
      eyeColor:  rawAvatar.eyeColor,
      helmetColor:    findItem(rawAvatar.equippedHelmet)?.color    ?? null,
      armorColor:     findItem(rawAvatar.equippedArmor)?.color     ?? null,
      weaponColor:    findItem(rawAvatar.equippedWeapon)?.color    ?? null,
      capeColor:      findItem(rawAvatar.equippedCape)?.color      ?? null,
      accessoryColor: findItem(rawAvatar.equippedAccessory)?.color ?? null,
    };
  })() : null;
  const guestHistory = !isAuthenticated ? guestStorage.getGuestCompletionHistory(28) : [];
  const completionHistory = isAuthenticated ? authHistory : guestHistory;

  // Bonus XP mutation (for LifeScheduler timer)
  const bonusXPMutation = useMutation({
    mutationFn: async (xp: number) => {
      if (isAuthenticated) {
        const res = await apiRequest('POST', '/api/xp/bonus', { xp });
        return res.json();
      } else {
        return guestStorage.awardGuestBonusXP(xp);
      }
    },
    onSuccess: () => {
      if (isAuthenticated) {
        queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      } else {
        refreshGuestUser();
      }
    },
  });

  useEffect(() => { checkStreak(); }, []);

  // Track level ups
  useEffect(() => {
    if (user?.currentLevel && user.currentLevel > prevLevelRef.current) {
      prevLevelRef.current = user.currentLevel;
    }
  }, [user?.currentLevel]);

  const handleCompleteHabit = (id: string) => {
    const habit = habits.find((h: any) => h.id === id);
    if (!habit) return;
    const isCompleted = completions.some((c: any) => c.habitId === id);
    const questType: QuestType = (habit.questType as QuestType) || 'daily';
    const xpValue = Math.floor(habit.xpValue * XP_MULT[questType]);
    completeHabit({ habitId: id, xpValue, isCompleted });
  };

  const handleCreateHabit = (data: { title: string; xpValue: number; icon: string; questType?: QuestType }) => {
    createHabit(data);
    toast({ title: "Quest created!", description: "Start earning XP by completing it daily." });
  };

  const handleTimerComplete = (xp: number, category: string) => {
    bonusXPMutation.mutate(xp);
    toast({
      title: `Time block complete! +${xp} XP`,
      description: `Great work on your ${category} session.`,
    });
  };

  // Stats
  const completedToday = completions.length;
  const dailyXP = completions.reduce((s: number, c: any) => s + c.xpEarned, 0);
  const dailyGoal = 300;
  const totalXP = user?.totalXP || 0;
  const currentLevel = user?.currentLevel || 1;
  const currentStreak = user?.currentStreak || 0;
  const xpForNextLevel = 1000;
  const currentLevelXP = totalXP % 1000;

  const habitsWithCompletion = habits.map((habit: any) => ({
    ...habit,
    completed: completions.some((c: any) => c.habitId === habit.id),
  }));

  const todayMoodValue = (todayMood as any)?.mood;

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container mx-auto px-4 md:px-6 lg:px-8 py-8 space-y-8">

        {/* Recovery banner */}
        {inRecoveryMode && <RecoveryBanner streak={currentStreak} />}

        {/* Page header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold font-display">
              Welcome back, {user?.firstName || 'Hero'}!
              {!isAuthenticated && (
                <span className="text-muted-foreground text-base ml-2">(Guest Mode)</span>
              )}
            </h1>
            <p className="text-muted-foreground">Let's level up your day</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Link href="/social">
              <Button variant="outline" className="gap-2" data-testid="button-go-social">
                <Users className="w-4 h-4" />
                Community
              </Button>
            </Link>
            <Button
              variant="outline"
              onClick={() => setShowRecap(true)}
              className="gap-2"
              data-testid="button-daily-recap"
            >
              <CalendarDays className="w-4 h-4" />
              Daily Recap
            </Button>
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
                Login to Save
              </Button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* ── Left column: quests + tools ── */}
          <div className="lg:col-span-2 space-y-6">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <h2 className="text-2xl font-bold font-display">Today's Quests</h2>
              <CreateHabitDialog onCreateHabit={handleCreateHabit} />
            </div>

            {habitsWithCompletion.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <p>No quests yet. Create your first quest to start earning XP!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {habitsWithCompletion.map((habit: any) => (
                  <HabitCard
                    key={habit.id}
                    {...habit}
                    streak={currentStreak}
                    questType={habit.questType || 'daily'}
                    onComplete={handleCompleteHabit}
                  />
                ))}
              </div>
            )}

            <LifeScheduler onTimerComplete={handleTimerComplete} />

            <MoodTracker todayMood={todayMood} onSaveMood={saveMood} />

            <ReflectionLog
              todayReflection={todayReflection}
              recentReflections={recentReflections}
              onSaveReflection={saveReflection}
            />

            <DailyQuote />
            <SupportSection />
          </div>

          {/* ── Right column: stats + coach ── */}
          <div className="space-y-6">
            <div className="flex justify-center">
              <LevelDisplay
                currentXP={currentLevelXP}
                xpForNextLevel={xpForNextLevel}
                level={currentLevel}
              />
            </div>

            <XPProgressBar current={dailyXP} max={dailyGoal} label="Daily XP Goal" />

            <div className="grid grid-cols-1 gap-3">
              <StatsCard title="Current Streak" value={`${currentStreak} days`} icon={Flame} iconColor="text-orange-500" />
              <StatsCard title="Total XP" value={totalXP.toLocaleString()} icon={Trophy} iconColor="text-primary" />
              <StatsCard title="Completed Today" value={`${completedToday}/${habits.length}`} icon={Target} iconColor="text-chart-3" />
            </div>

            <AICoach
              habits={habits}
              completions={completions}
              streak={currentStreak}
              mood={todayMoodValue}
              level={currentLevel}
              inRecoveryMode={inRecoveryMode}
              avatarAppearance={avatarAppearance}
              avatarName={rawAvatar?.avatarName}
            />

            <AnalyticsHeatmap completions={completionHistory} days={28} />

            <MoodChart moods={recentMoods} />
          </div>
        </div>
      </main>

      {/* Daily Recap Modal */}
      <DailyRecap
        open={showRecap}
        onClose={() => setShowRecap(false)}
        totalXP={totalXP}
        currentLevel={currentLevel}
        currentLevelXP={currentLevelXP}
        streak={currentStreak}
        habitsCompleted={completedToday}
        habitsTotal={habits.length}
        dailyXP={dailyXP}
        moodLogged={!!todayMood}
        moodType={todayMoodValue}
        prevLevel={prevLevelRef.current}
      />
    </div>
  );
}
