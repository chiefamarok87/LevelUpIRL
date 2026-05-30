import { useEffect, useRef, useState } from "react";
import { Footprints, Bell, BellOff, Play, Square, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

const STORAGE_KEY = "level-up-irl-move-reminders";
const INTERVALS = [30, 45, 60, 90] as const;

const ACTIVITIES = [
  "Stand up and stretch toward the ceiling for 20 seconds.",
  "Walk to another room and grab a glass of water.",
  "Roll your shoulders back 10 times, then your neck slowly.",
  "Look at something 20 feet away for 20 seconds (the 20-20-20 rule).",
  "Do 10 bodyweight squats to get the blood flowing.",
  "March in place for 30 seconds.",
  "Open a window and take 5 slow, deep breaths.",
];

interface MoveState {
  enabled: boolean;
  intervalMin: number;
  nextAt: number | null;
}

function load(): MoveState {
  try {
    return (JSON.parse(localStorage.getItem(STORAGE_KEY) || "null") as MoveState) ?? { enabled: false, intervalMin: 60, nextAt: null };
  } catch {
    return { enabled: false, intervalMin: 60, nextAt: null };
  }
}
function save(state: MoveState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export default function MoveReminders({ onReward }: { onReward?: (xp: number, category: string) => void } = {}) {
  const { toast } = useToast();
  const [state, setState] = useState<MoveState>({ enabled: false, intervalMin: 60, nextAt: null });
  const [now, setNow] = useState(Date.now());
  const [notifOk, setNotifOk] = useState(false);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setState(load());
    if ("Notification" in window) setNotifOk(Notification.permission === "granted");
  }, []);

  const update = (next: MoveState) => { save(next); setState(next); };

  const fire = () => {
    const activity = ACTIVITIES[Math.floor(Math.random() * ACTIVITIES.length)];
    toast({ title: "Time to move!", description: activity });
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification("Get up and move", { body: activity });
    }
  };

  // Reminder loop.
  useEffect(() => {
    if (!state.enabled) return;
    tickRef.current = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (state.nextAt != null && t >= state.nextAt) {
        fire();
        update({ ...state, nextAt: t + state.intervalMin * 60000 });
      }
    }, 1000);
    return () => { if (tickRef.current) clearInterval(tickRef.current); };
  }, [state.enabled, state.nextAt, state.intervalMin]);

  const requestNotifs = async () => {
    if (!("Notification" in window)) { toast({ title: "Notifications not supported", variant: "destructive" }); return; }
    const r = await Notification.requestPermission();
    setNotifOk(r === "granted");
    if (r === "granted") toast({ title: "Movement alarms enabled" });
  };

  const toggle = () => {
    if (state.enabled) {
      update({ ...state, enabled: false, nextAt: null });
      toast({ title: "Reminders paused" });
    } else {
      update({ ...state, enabled: true, nextAt: Date.now() + state.intervalMin * 60000 });
      toast({ title: "Reminders on", description: `We'll nudge you every ${state.intervalMin} minutes.` });
      if (!notifOk) requestNotifs();
    }
  };

  const setInterval_ = (min: number) => {
    update({ ...state, intervalMin: min, nextAt: state.enabled ? Date.now() + min * 60000 : null });
  };

  const movedNow = () => {
    onReward?.(5, "movement");
    toast({ title: "Nice! +5 XP", description: "Every bit of movement keeps you sharp." });
    if (state.enabled) update({ ...state, nextAt: Date.now() + state.intervalMin * 60000 });
  };

  const remainingMs = state.enabled && state.nextAt != null ? Math.max(0, state.nextAt - now) : 0;
  const remainingMin = Math.floor(remainingMs / 60000);
  const remainingSec = Math.floor((remainingMs % 60000) / 1000);

  return (
    <div className="space-y-4" data-testid="widget-movement-body">
      <p className="text-sm text-muted-foreground">
        Long sessions are hard on your body. Get a nudge to stand up and move on a schedule.
      </p>

      {/* Interval picker */}
      <div className="space-y-1.5">
        <p className="text-xs font-semibold text-muted-foreground">Remind me every</p>
        <div className="flex flex-wrap gap-2">
          {INTERVALS.map((min) => {
            const sel = state.intervalMin === min;
            return (
              <button
                key={min}
                onClick={() => setInterval_(min)}
                className={`rounded-md border px-3 py-1.5 text-sm font-medium hover-elevate ${sel ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground"}`}
                data-testid={`button-interval-${min}`}
              >
                {min} min
              </button>
            );
          })}
        </div>
      </div>

      {/* Status / countdown */}
      {state.enabled ? (
        <div className="rounded-md border border-primary/30 bg-primary/5 p-4 text-center">
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Footprints className="h-4 w-4 text-primary" /> Next move break in
          </div>
          <p className="font-mono text-4xl font-bold tracking-wider text-primary" data-testid="text-move-countdown">
            {String(remainingMin).padStart(2, "0")}:{String(remainingSec).padStart(2, "0")}
          </p>
        </div>
      ) : (
        <div className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
          Reminders are off.
        </div>
      )}

      {/* Controls */}
      <div className="flex flex-wrap gap-2">
        <Button variant={state.enabled ? "outline" : "default"} onClick={toggle} className="flex-1 gap-2" data-testid="button-toggle-reminders">
          {state.enabled ? <><Square className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Start Reminders</>}
        </Button>
        <Button variant="outline" onClick={movedNow} className="flex-1 gap-2" data-testid="button-i-moved">
          <Check className="h-4 w-4" /> I Moved
        </Button>
      </div>

      {/* Notifications */}
      {!notifOk ? (
        <button onClick={requestNotifs} className="flex w-full items-center justify-center gap-1.5 rounded-md border border-dashed py-2 text-xs text-muted-foreground hover-elevate" data-testid="button-move-notifs">
          <BellOff className="h-3 w-3" /> Enable alarm notifications
        </button>
      ) : (
        <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
          <Bell className="h-3 w-3 text-primary" /> Alarms will notify you even in another tab
        </p>
      )}
    </div>
  );
}
