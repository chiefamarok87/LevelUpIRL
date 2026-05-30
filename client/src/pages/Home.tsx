import { useEffect, useState, useRef } from "react";
import { Flame, Trophy, Target, LogOut, Users, CalendarDays, Coins } from "lucide-react";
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
import CelebrationOverlay from "@/components/CelebrationOverlay";
import AvatarDisplay from "@/components/AvatarDisplay";
import { resolveAppearance, type AvatarAppearance } from "@shared/avatarCatalog";
import RecoveryBanner from "@/components/RecoveryBanner";
import AnalyticsHeatmap from "@/components/AnalyticsHeatmap";
import { Button } from "@/components/ui/button";

type QuestType = "daily" | "side" | "boss";
const XP_MULT: Record<QuestType, number> = { daily: 1, side: 1.2, boss: 1.5 };

const DAILY_QUOTES = [
  "Every quest completed is a step toward the person you're becoming.",
  "Real power isn't earned in a game — it's built in real life.",
  "Show up today. Your future self is counting on you.",
  "The grind is real. So are the results.",
  "Level up your habits, level up your life.",
  "Champions are made in the daily grind, not the highlight reel.",
  "Your avatar levels up because YOU do.",
  "Small consistent actions create legendary results.",
  "The best time to start was yesterday. The next best time is now.",
  "Your streak is proof that you show up.",
  "Discipline beats motivation every single day.",
  "Every level requires leaving your comfort zone.",
  "Progress isn't always visible, but it is always real.",
  "The grind you put in today is the legend you build tomorrow.",
];

const LEVEL_TITLES_HOME = [
  { min: 1,  max: 2,   title: "Beginner Grinder"   },
  { min: 3,  max: 5,   title: "Rising Player"       },
  { min: 6,  max: 10,  title: "Focused Player"      },
  { min: 11, max: 20,  title: "Disciplined Builder" },
  { min: 21, max: 30,  title: "Veteran Achiever"    },
  { min: 31, max: 50,  title: "Elite Performer"     },
  { min: 51, max: 999, title: "IRL Champion"        },
];
function getLevelTitleHome(level: number) {
  return LEVEL_TITLES_HOME.find(t => level >= t.min && level <= t.max)?.title || "IRL Champion";
}
const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);
const dailyQuote = DAILY_QUOTES[dayOfYear % DAILY_QUOTES.length];

export default function Home() {
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const today = new Date().toISOString().split('T')[0];

  const { user, inRecoveryMode, checkStreak, refreshGuestUser, isLoaded } = useUserData();
  const { habits, createHabit } = useHabits();
  const { completions, completeHabit, isLoaded: completionsLoaded } = useCompletions(today, refreshGuestUser);

  const { moods: recentMoods, refresh: refreshRecentMoods } = useRecentMoods();
  const { mood: todayMood, saveMood } = useMood(today, refreshGuestUser, refreshRecentMoods);

  const { reflections: recentReflections, refresh: refreshRecentReflections } = useRecentReflections();
  const { reflection: todayReflection, saveReflection } = useReflection(today, refreshRecentReflections);

  const [showRecap, setShowRecap] = useState(false);
  const prevLevelRef = useRef<number>(user?.currentLevel || 1);

  // ── Quest completion + level-up celebration ───────────────────
  const [celebration, setCelebration] = useState<{
    id: number;
    variant: "quest" | "all" | "levelup";
    message: string;
    subMessage?: string;
    level?: number;
  } | null>(null);
  const prevCompletedRef = useRef<number>(completions.length);
  const celebReady = useRef(false);
  const levelReady = useRef(false);
  const celebId = useRef(0);

  // Quest-completion celebration. We wait for the real completions to load, then
  // the first loaded render only records the baseline (no celebration) so the
  // initial 0 → N jump on load never fires. Only genuine increases afterwards
  // celebrate — regardless of how long loading took.
  useEffect(() => {
    if (!completionsLoaded) return;
    const count = completions.length;
    const total = habits.length;
    if (!celebReady.current) {
      prevCompletedRef.current = count;
      celebReady.current = true;
      return;
    }
    if (count > prevCompletedRef.current) {
      const allDone = total > 0 && count >= total;
      const streakNow = user?.currentStreak || 0;
      celebId.current += 1;
      setCelebration({
        id: celebId.current,
        variant: allDone ? "all" : "quest",
        message: allDone ? "All quests cleared!" : "Quest complete!",
        subMessage: allDone
          ? "Legendary work today — you've earned your rest."
          : streakNow >= 3
            ? `${streakNow}-day streak burning bright. Keep going!`
            : "Nice momentum — keep it rolling.",
      });
    }
    prevCompletedRef.current = count;
  }, [completions.length, habits.length, user?.currentStreak, completionsLoaded]);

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

  // Emotes received since last visit — surfaced as a badge on the Community link.
  const { data: missedEmotes = [] } = useQuery<any[]>({
    queryKey: ['/api/avatar/emotes/missed'],
    enabled: isAuthenticated,
  });
  const guestAvatar = !isAuthenticated ? guestStorage.getGuestAvatarConfig() : null;
  const rawAvatar = isAuthenticated ? authAvatar : guestAvatar;

  const avatarAppearance: AvatarAppearance | null = rawAvatar ? resolveAppearance(rawAvatar) : null;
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

  // Track level ups — celebrate crossing into a new level. We wait for the real
  // user data to load, then the first loaded render only records the baseline
  // level (no celebration), so the default 1 → real-level jump on load never
  // fires a false celebration, no matter how long loading takes.
  useEffect(() => {
    if (!isLoaded) return;
    const lvl = user?.currentLevel || 1;
    if (!levelReady.current) {
      prevLevelRef.current = lvl;
      levelReady.current = true;
      return;
    }
    if (lvl > prevLevelRef.current) {
      celebId.current += 1;
      setCelebration({
        id: celebId.current,
        variant: "levelup",
        level: lvl,
        message: `Level ${lvl} reached!`,
        subMessage: `You're now a ${getLevelTitleHome(lvl)}.`,
      });
      prevLevelRef.current = lvl;
    }
  }, [user?.currentLevel, isLoaded]);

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

      {celebration && (
        <CelebrationOverlay
          key={celebration.id}
          variant={celebration.variant}
          message={celebration.message}
          subMessage={celebration.subMessage}
          level={celebration.level}
          avatarAppearance={avatarAppearance}
          onDone={() => setCelebration(null)}
        />
      )}

      <main className="container mx-auto px-4 md:px-6 lg:px-8 py-8 space-y-8">

        {/* Recovery banner */}
        {inRecoveryMode && <RecoveryBanner streak={currentStreak} />}

        {/* Avatar Hero */}
        <div className="relative rounded-xl border border-border bg-gradient-to-br from-primary/5 via-background to-chart-2/5 p-5">
          <div className="flex items-center gap-5 flex-wrap">
            <Link href="/avatar">
              <div className="shrink-0 cursor-pointer hover-elevate rounded-xl p-1 -m-1" data-testid="link-avatar-hero">
                <AvatarDisplay appearance={avatarAppearance || undefined} size="lg" />
              </div>
            </Link>
            <div className="flex-1 min-w-[180px]">
              <p className="text-xs font-semibold text-primary uppercase tracking-wide mb-0.5">
                Level {currentLevel} · {getLevelTitleHome(currentLevel)}
                {!isAuthenticated && <span className="text-muted-foreground normal-case ml-2 font-normal">(Guest)</span>}
              </p>
              <h2 className="text-xl font-bold font-display mb-1">
                Hey, {rawAvatar?.avatarName || user?.firstName || 'Hero'}!
              </h2>
              <p className="text-sm text-muted-foreground italic leading-relaxed mb-3 hidden sm:block">
                "{dailyQuote}"
              </p>
              <div className="flex items-center gap-4 mb-3 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <Coins className="w-4 h-4 text-yellow-400" />
                  <span className="font-mono font-bold text-yellow-400 text-sm" data-testid="text-gold-hero">{user?.gold || 0}</span>
                  <span className="text-xs text-muted-foreground">Level Coins</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-orange-400" />
                  <span className="font-mono font-bold text-sm" data-testid="text-streak-hero">{currentStreak}</span>
                  <span className="text-xs text-muted-foreground">day streak</span>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <Link href="/social">
                  <Button variant="outline" size="sm" className="gap-2 relative" data-testid="button-go-social">
                    <Users className="w-3.5 h-3.5" />
                    Community
                    {isAuthenticated && missedEmotes.length > 0 && (
                      <span
                        className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center leading-none"
                        data-testid="badge-home-missed-emotes"
                      >
                        {missedEmotes.length}
                      </span>
                    )}
                  </Button>
                </Link>
                <Button
                  onClick={() => setShowRecap(true)}
                  className="gap-2"
                  data-testid="button-daily-recap"
                >
                  <CalendarDays className="w-3.5 h-3.5" />
                  Daily Recap
                </Button>
                {isAuthenticated ? (
                  <Button variant="ghost" size="sm" onClick={() => window.location.href = '/api/logout'} className="gap-2 text-muted-foreground" data-testid="button-logout">
                    <LogOut className="w-3.5 h-3.5" />
                    Logout
                  </Button>
                ) : (
                  <Button size="sm" onClick={() => window.location.href = '/api/login'} className="gap-2" data-testid="button-login">
                    <Trophy className="w-3.5 h-3.5" />
                    Login to Save
                  </Button>
                )}
              </div>
            </div>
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
