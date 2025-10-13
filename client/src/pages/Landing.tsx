import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Trophy, Target, Flame, TrendingUp, Sparkles } from "lucide-react";
import Header from "@/components/Header";
import heroImage from "@assets/stock_images/gamer_at_computer_de_2cfd5109.jpg";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container mx-auto px-4 md:px-6 lg:px-8 py-8 space-y-16">
        {/* Hero Section */}
        <div className="relative h-[60vh] md:h-[70vh] overflow-hidden rounded-xl">
          <div className="absolute inset-0">
            <img
              src={heroImage}
              alt="Gamer balancing life and gaming"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-background/40" />
          </div>
          <div className="relative h-full flex flex-col items-center justify-center text-center px-4 space-y-6">
            <h1 className="text-5xl md:text-7xl font-bold font-display text-white">
              Level Up Your Life
            </h1>
            <p className="text-xl md:text-2xl text-gray-200 max-w-2xl">
              Balance gaming with real-world achievements. Track habits, earn XP, and become the best version of yourself.
            </p>
            <Button
              size="lg"
              className="text-lg px-8 py-6 gap-2"
              onClick={() => window.location.href = '/api/login'}
              data-testid="button-get-started"
            >
              <Trophy className="w-5 h-5" />
              Get Started Free
            </Button>
          </div>
        </div>

        {/* Features */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="p-6 hover-elevate">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <Target className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-bold">Daily Habits</h3>
              <p className="text-muted-foreground">
                Create custom habits and earn XP for completing them each day.
              </p>
            </div>
          </Card>

          <Card className="p-6 hover-elevate">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-chart-2/20 flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-chart-2" />
              </div>
              <h3 className="text-xl font-bold">Level System</h3>
              <p className="text-muted-foreground">
                Gain levels as you complete tasks. Every 1,000 XP unlocks a new level.
              </p>
            </div>
          </Card>

          <Card className="p-6 hover-elevate">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-orange-500/20 flex items-center justify-center">
                <Flame className="w-6 h-6 text-orange-500" />
              </div>
              <h3 className="text-xl font-bold">Streak Tracking</h3>
              <p className="text-muted-foreground">
                Build momentum with daily streaks. Stay consistent and watch your streak grow.
              </p>
            </div>
          </Card>

          <Card className="p-6 hover-elevate">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-chart-3/20 flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-chart-3" />
              </div>
              <h3 className="text-xl font-bold">Mood & Reflection</h3>
              <p className="text-muted-foreground">
                Track your emotional state and reflect on daily wins. Earn bonus XP for positive vibes!
              </p>
            </div>
          </Card>
        </div>

        {/* CTA Section */}
        <div className="text-center space-y-6 py-12">
          <h2 className="text-4xl md:text-5xl font-bold font-display">
            Ready to Level Up IRL?
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Join gamers who are mastering both virtual worlds and real life. Start your journey today.
          </p>
          <Button
            size="lg"
            className="text-lg px-8 py-6"
            onClick={() => window.location.href = '/api/login'}
            data-testid="button-start-now"
          >
            Start Now - It's Free
          </Button>
        </div>
      </main>
    </div>
  );
}
