import { Link } from "wouter";
import { ChevronLeft, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import Header from "@/components/Header";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

export default function Settings() {
  const { appReduceMotion, setAppReduceMotion, osReduceMotion, reducedMotion } =
    useReducedMotion();

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container mx-auto px-4 md:px-6 lg:px-8 py-8 max-w-2xl">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/">
            <Button size="icon" variant="ghost" data-testid="button-back" title="Back">
              <ChevronLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold font-display" data-testid="text-settings-title">
              Settings
            </h1>
            <p className="text-sm text-muted-foreground">Tune how the app feels.</p>
          </div>
        </div>

        <Card className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-5 h-5 text-primary" />
            <h2 className="font-display font-semibold text-lg">Motion &amp; Effects</h2>
          </div>

          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <Label htmlFor="reduce-motion" className="text-base">
                Reduce motion
              </Label>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Turn off confetti bursts and companion emote animations for a calmer
                experience. Celebrations still appear — they just fade in gently.
              </p>
            </div>
            <Switch
              id="reduce-motion"
              checked={appReduceMotion}
              onCheckedChange={setAppReduceMotion}
              data-testid="switch-reduce-motion"
            />
          </div>

          {osReduceMotion && (
            <p
              className="text-xs text-muted-foreground mt-4 leading-relaxed"
              data-testid="text-os-reduce-motion"
            >
              Your device is set to reduce motion, so animations are already calmed
              {appReduceMotion ? "." : " regardless of this toggle."}
            </p>
          )}

          <p className="text-xs text-muted-foreground mt-4" data-testid="status-reduce-motion">
            Motion is currently {reducedMotion ? "reduced" : "on"}.
          </p>
        </Card>
      </main>
    </div>
  );
}
