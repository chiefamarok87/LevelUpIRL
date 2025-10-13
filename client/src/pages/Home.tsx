import { useState } from "react";
import { Flame, Trophy, Target, Calendar } from "lucide-react";
import Header from "@/components/Header";
import HeroSection from "@/components/HeroSection";
import LevelDisplay from "@/components/LevelDisplay";
import XPProgressBar from "@/components/XPProgressBar";
import HabitCard from "@/components/HabitCard";
import DailyQuote from "@/components/DailyQuote";
import StatsCard from "@/components/StatsCard";
import CreateHabitDialog from "@/components/CreateHabitDialog";

//todo: remove mock functionality - replace with real data from backend
const mockHabits = [
  { id: "1", title: "30-minute workout", xpValue: 50, icon: "workout", streak: 5, completed: false },
  { id: "2", title: "10-minute meditation", xpValue: 25, icon: "meditation", streak: 3, completed: false },
  { id: "3", title: "Gaming in moderation (2hrs max)", xpValue: 30, icon: "gaming", streak: 7, completed: true },
  { id: "4", title: "Healthy meal prep", xpValue: 40, icon: "target", streak: 2, completed: false },
];

export default function Home() {
  //todo: remove mock functionality
  const [habits, setHabits] = useState(mockHabits);
  const [dailyXP, setDailyXP] = useState(80);
  const [totalXP] = useState(2450);
  const [currentLevel] = useState(8);
  const [streak] = useState(7);

  const dailyGoal = 300;
  const xpForNextLevel = 1000;
  const currentLevelXP = 750;

  const handleCompleteHabit = (id: string) => {
    const habit = habits.find((h) => h.id === id);
    if (!habit) return;

    setHabits(habits.map((h) =>
      h.id === id ? { ...h, completed: !h.completed } : h
    ));

    if (!habit.completed) {
      setDailyXP(prev => prev + habit.xpValue);
    } else {
      setDailyXP(prev => Math.max(0, prev - habit.xpValue));
    }
  };

  const handleCreateHabit = (newHabit: { title: string; xpValue: number; icon: string }) => {
    const habit = {
      id: String(Date.now()),
      ...newHabit,
      streak: 0,
      completed: false,
    };
    setHabits([...habits, habit]);
  };

  const completedToday = habits.filter(h => h.completed).length;

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container mx-auto px-4 md:px-6 lg:px-8 py-8 space-y-8">
        <HeroSection />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-3xl font-bold font-display">Today's Habits</h2>
              <CreateHabitDialog onCreateHabit={handleCreateHabit} />
            </div>

            <div className="space-y-4">
              {habits.map((habit) => (
                <HabitCard
                  key={habit.id}
                  {...habit}
                  onComplete={handleCompleteHabit}
                />
              ))}
            </div>

            <div className="pt-4">
              <DailyQuote />
            </div>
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
                value={`${streak} days`}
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
              <StatsCard
                title="Days Active"
                value="23"
                icon={Calendar}
                iconColor="text-chart-2"
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
