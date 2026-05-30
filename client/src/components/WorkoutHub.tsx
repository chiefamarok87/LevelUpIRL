import { useEffect, useState } from "react";
import { Link } from "wouter";
import { Dumbbell, Check, ChevronRight, HeartPulse, Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

interface Routine {
  id: string;
  name: string;
  duration: string;
  xp: number;
  blurb: string;
  exercises: string[];
}

const ROUTINES: Routine[] = [
  {
    id: "desk-reset",
    name: "Desk Reset",
    duration: "5 min",
    xp: 25,
    blurb: "Loosen up between matches without leaving your setup.",
    exercises: ["Neck rolls x10", "Shoulder shrugs x15", "Seated spinal twist 30s/side", "Wrist circles x10 each way", "Standing hamstring reach x30s"],
  },
  {
    id: "bodyweight-burner",
    name: "Bodyweight Burner",
    duration: "10 min",
    xp: 50,
    blurb: "A quick full-body circuit — no equipment needed.",
    exercises: ["Squats x15", "Push-ups x10", "Lunges x10/leg", "Plank 30s", "Jumping jacks x20", "Rest 30s, repeat once"],
  },
  {
    id: "mobility-flow",
    name: "Mobility Flow",
    duration: "7 min",
    xp: 40,
    blurb: "Undo hours of sitting and move through full ranges.",
    exercises: ["Cat-cow x10", "Hip circles x10/side", "World's greatest stretch 30s/side", "Ankle rolls x10", "Child's pose 30s"],
  },
];

const BODY_TIPS = [
  "Protein at every meal builds the body that holds your posture through long sessions.",
  "Drink water before you feel thirsty — even mild dehydration slows reaction time.",
  "Stand and walk 5 minutes for every hour seated to protect your back.",
  "Sleep is the real cheat code: 7-9 hours rebuilds muscle and reflexes.",
  "Morning sunlight sets your energy and sleep rhythm for the whole day.",
];

const STORAGE_KEY = "level-up-irl-workout-done";

function loadDone(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null") as { date: string; ids: string[] } | null;
    const today = new Date().toDateString();
    return raw && raw.date === today ? raw.ids : [];
  } catch {
    return [];
  }
}
function saveDone(ids: string[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ date: new Date().toDateString(), ids }));
}

export default function WorkoutHub({ onReward }: { onReward?: (xp: number, category: string) => void } = {}) {
  const { toast } = useToast();
  const [open, setOpen] = useState<string | null>(null);
  const [done, setDone] = useState<string[]>([]);

  useEffect(() => { setDone(loadDone()); }, []);

  const complete = (r: Routine) => {
    if (done.includes(r.id)) return;
    const next = [...done, r.id];
    setDone(next);
    saveDone(next);
    onReward?.(r.xp, "workout");
    toast({ title: `${r.name} complete! +${r.xp} XP`, description: "Your body thanks you. Hydrate and get back to it." });
  };

  return (
    <div className="space-y-4" data-testid="widget-workout-body">
      <p className="text-sm text-muted-foreground">Quick routines built for gamers. Complete one to earn XP.</p>

      {/* Coaching entry point */}
      <Link href="/fitness">
        <button
          type="button"
          className="flex w-full items-center gap-3 rounded-md border border-primary/30 bg-primary/5 p-3 text-left hover-elevate"
          data-testid="button-meet-coach"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/15">
            <Sparkles className="h-4 w-4 text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">Meet your coach: Rachel Jones</p>
            <p className="text-xs text-muted-foreground">1:1 coaching, programs & real transformations</p>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
        </button>
      </Link>

      <div className="space-y-2">
        {ROUTINES.map((r) => {
          const isOpen = open === r.id;
          const isDone = done.includes(r.id);
          return (
            <div key={r.id} className={`rounded-md border p-3 ${isDone ? "border-primary/40 bg-primary/5" : "border-border"}`} data-testid={`routine-${r.id}`}>
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : r.id)}
                className="flex w-full items-center gap-3 rounded-md text-left hover-elevate"
                data-testid={`button-toggle-routine-${r.id}`}
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/15">
                  <Dumbbell className="h-4 w-4 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold">{r.name}</p>
                    <Badge variant="secondary">{r.duration}</Badge>
                    {isDone && <Badge className="gap-1"><Check className="h-3 w-3" /> Done</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground">{r.blurb}</p>
                </div>
                <ChevronRight className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${isOpen ? "rotate-90" : ""}`} />
              </button>

              {isOpen && (
                <div className="mt-3 space-y-2">
                  <ul className="space-y-1.5">
                    {r.exercises.map((ex, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm" data-testid={`exercise-${r.id}-${i}`}>
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-bold text-muted-foreground">{i + 1}</span>
                        {ex}
                      </li>
                    ))}
                  </ul>
                  <Button
                    size="sm"
                    onClick={() => complete(r)}
                    disabled={isDone}
                    className="w-full gap-2"
                    data-testid={`button-complete-routine-${r.id}`}
                  >
                    <Check className="h-4 w-4" /> {isDone ? "Completed today" : `Mark complete · +${r.xp} XP`}
                  </Button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Body tips */}
      <div className="rounded-md bg-muted/30 p-4">
        <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
          <HeartPulse className="h-4 w-4 text-chart-1" /> Body Tips
        </div>
        <ul className="space-y-1.5">
          {BODY_TIPS.map((t, i) => (
            <li key={i} className="flex gap-2 text-xs text-muted-foreground" data-testid={`body-tip-${i}`}>
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-chart-1" />
              {t}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
