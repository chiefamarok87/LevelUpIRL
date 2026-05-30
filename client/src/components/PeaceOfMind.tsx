import { useEffect, useRef, useState } from "react";
import { Wind, RefreshCw, Play, Square, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

const TIPS = [
  "Lost a match? Take three slow breaths before queuing again. Tilt fades fast when you breathe.",
  "Your worth isn't your rank. A bad game is data, not a verdict.",
  "Step away every hour. Your aim and your mind both sharpen after a short break.",
  "Name what you feel. Saying 'I'm frustrated' out loud loosens its grip.",
  "Unclench your jaw and drop your shoulders — tension hides in the body during clutch moments.",
  "Compare your runs to your past self, not to streamers. You're climbing your own ladder.",
  "Before bed, swap the screen for two minutes of slow breathing to sleep deeper.",
  "One toxic teammate doesn't get to own your mood. Mute, breathe, refocus.",
];

// Box breathing: equal 4s phases.
const PHASES = [
  { label: "Breathe in", ms: 4000, scale: 1 },
  { label: "Hold", ms: 4000, scale: 1 },
  { label: "Breathe out", ms: 4000, scale: 0.55 },
  { label: "Hold", ms: 4000, scale: 0.55 },
];
const TARGET_CYCLES = 3;

export default function PeaceOfMind({ onReward }: { onReward?: (xp: number, category: string) => void } = {}) {
  const [tip, setTip] = useState(0);
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState(0);
  const [cycles, setCycles] = useState(0);
  const rewarded = useRef(false);

  const nextTip = () => setTip((t) => (t + 1) % TIPS.length);

  // Advance breathing phases while running.
  useEffect(() => {
    if (!running) return;
    const id = setTimeout(() => {
      const next = (phase + 1) % PHASES.length;
      if (next === 0) setCycles((c) => c + 1);
      setPhase(next);
    }, PHASES[phase].ms);
    return () => clearTimeout(id);
  }, [running, phase]);

  // Reward after completing a full set.
  useEffect(() => {
    if (running && cycles >= TARGET_CYCLES && !rewarded.current) {
      rewarded.current = true;
      onReward?.(15, "calm");
      setRunning(false);
    }
  }, [running, cycles, onReward]);

  const start = () => {
    rewarded.current = false;
    setCycles(0);
    setPhase(0);
    setRunning(true);
  };
  const stop = () => setRunning(false);

  const cur = PHASES[phase];
  const scale = running ? cur.scale : 0.55;
  const done = !running && cycles >= TARGET_CYCLES;

  return (
    <div className="space-y-4" data-testid="widget-peace-body">
      {/* Breathing exercise */}
      <div className="rounded-md bg-muted/30 p-4">
        <div className="mb-1 flex items-center gap-2 text-sm font-semibold">
          <Wind className="h-4 w-4 text-primary" /> Box Breathing
        </div>
        <p className="mb-4 text-xs text-muted-foreground">Follow the circle: in for 4, hold for 4, out for 4, hold for 4.</p>

        <div className="relative mx-auto mb-4 flex h-40 w-40 items-center justify-center">
          {/* Static guide ring */}
          <div className="absolute inset-0 rounded-full border border-primary/20" />
          {/* Animated breathing orb */}
          <div
            className="flex h-40 w-40 items-center justify-center rounded-full bg-primary/15"
            style={{
              transform: `scale(${scale})`,
              transition: `transform ${cur.ms}ms ease-in-out`,
            }}
          >
            <div className="rounded-full bg-primary/25 p-6">
              <span className="text-sm font-semibold text-primary" data-testid="text-breath-phase">
                {running ? cur.label : done ? "Done" : "Ready"}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center gap-3">
          {running ? (
            <Button variant="outline" onClick={stop} className="gap-2" data-testid="button-stop-breathing">
              <Square className="h-4 w-4" /> Stop
            </Button>
          ) : (
            <Button onClick={start} className="gap-2" data-testid="button-start-breathing">
              <Play className="h-4 w-4" /> {done ? "Breathe again" : "Start"}
            </Button>
          )}
          <span className="text-xs text-muted-foreground" data-testid="text-breath-cycles">
            {cycles}/{TARGET_CYCLES} cycles
          </span>
        </div>

        {done && (
          <p className="mt-3 flex items-center justify-center gap-1.5 text-xs font-medium text-primary">
            <Sparkles className="h-3.5 w-3.5" /> Nice work — you earned 15 XP for resetting.
          </p>
        )}
      </div>

      {/* Rotating tip */}
      <div className="rounded-md border border-border p-4">
        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Peace of mind</p>
        <p className="mb-3 text-sm leading-relaxed" data-testid="text-peace-tip">{TIPS[tip]}</p>
        <Button variant="ghost" size="sm" onClick={nextTip} className="gap-2" data-testid="button-next-tip">
          <RefreshCw className="h-3.5 w-3.5" /> Another tip
        </Button>
      </div>
    </div>
  );
}
