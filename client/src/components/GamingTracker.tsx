import { useEffect, useRef, useState } from "react";
import { Gamepad2, Play, Square, Coffee, Bell, BellOff, Clock, AlarmClock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  loadActive, saveActive, clearActive, addSession, loadSessions,
  currentPlayMs, currentBreakMs, todayPlayMinutes, fmtMinutes, fmtClock, isToday,
  type ActiveGaming, type GamingSession,
} from "@/lib/gamingLog";

// Nudge the player to take a break after this much continuous play.
const BREAK_NUDGE_MS = 60 * 60 * 1000;

function fmtTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export default function GamingTracker({ onReward }: { onReward?: (xp: number, category: string) => void } = {}) {
  const { toast } = useToast();
  const [active, setActive] = useState<ActiveGaming | null>(null);
  const [sessions, setSessions] = useState<GamingSession[]>([]);
  const [now, setNow] = useState(Date.now());
  const [notifOk, setNotifOk] = useState(false);
  const nudgedSegment = useRef<number | null>(null);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setActive(loadActive());
    setSessions(loadSessions());
    if ("Notification" in window) setNotifOk(Notification.permission === "granted");
  }, []);

  // Live clock while a session is running.
  useEffect(() => {
    if (active) {
      tickRef.current = setInterval(() => setNow(Date.now()), 1000);
      return () => { if (tickRef.current) clearInterval(tickRef.current); };
    }
  }, [active]);

  // Break nudge: after an hour of continuous play, suggest a break once per segment.
  useEffect(() => {
    if (!active || active.onBreak || active.segmentStart == null) return;
    const continuous = now - active.segmentStart;
    if (continuous >= BREAK_NUDGE_MS && nudgedSegment.current !== active.segmentStart) {
      nudgedSegment.current = active.segmentStart;
      toast({ title: "Time for a break", description: "You've been playing for an hour. Stand up, stretch and rest your eyes." });
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification("Take a gaming break", { body: "An hour of play — stretch, hydrate, and rest your eyes for a minute." });
      }
    }
  }, [now, active, toast]);

  const requestNotifs = async () => {
    if (!("Notification" in window)) { toast({ title: "Notifications not supported", variant: "destructive" }); return; }
    const r = await Notification.requestPermission();
    setNotifOk(r === "granted");
    if (r === "granted") toast({ title: "Break reminders enabled" });
  };

  const persist = (a: ActiveGaming | null) => {
    if (a) { saveActive(a); setActive({ ...a }); }
    else { clearActive(); setActive(null); }
  };

  const startSession = () => {
    const t = Date.now();
    nudgedSegment.current = null;
    persist({ startedAt: new Date(t).toISOString(), playMs: 0, segmentStart: t, onBreak: false, breakStart: null, breakMs: 0, breaks: 0 });
    toast({ title: "Session started", description: "Have fun — we'll remind you to take breaks." });
  };

  const takeBreak = () => {
    if (!active || active.segmentStart == null) return;
    const t = Date.now();
    persist({ ...active, playMs: active.playMs + (t - active.segmentStart), segmentStart: null, onBreak: true, breakStart: t, breaks: active.breaks + 1 });
    toast({ title: "On break", description: "Good call. Move around — the game will wait." });
  };

  const resumeSession = () => {
    if (!active || active.breakStart == null) return;
    const t = Date.now();
    nudgedSegment.current = null;
    persist({ ...active, breakMs: active.breakMs + (t - active.breakStart), breakStart: null, onBreak: false, segmentStart: t });
  };

  const endSession = () => {
    if (!active) return;
    const t = Date.now();
    const playMs = currentPlayMs(active, t);
    const breakMs = currentBreakMs(active, t);
    const playMinutes = Math.round(playMs / 60000);
    const session: GamingSession = {
      id: `gs_${t}`,
      startedAt: active.startedAt,
      endedAt: new Date(t).toISOString(),
      playMinutes,
      breaks: active.breaks,
      breakMinutes: Math.round(breakMs / 60000),
    };
    addSession(session);
    setSessions(loadSessions());
    persist(null);
    if (active.breaks > 0 && playMinutes >= 5) {
      onReward?.(10, "gaming");
      toast({ title: `Balanced session! +10 XP`, description: `${fmtMinutes(playMinutes)} played with ${active.breaks} break${active.breaks > 1 ? "s" : ""}. Healthy play pays off.` });
    } else {
      toast({ title: "Session logged", description: `${fmtMinutes(playMinutes)} of play recorded.` });
    }
  };

  const playMs = active ? currentPlayMs(active, now) : 0;
  const breakMs = active ? currentBreakMs(active, now) : 0;
  const continuousMs = active && active.segmentStart != null ? now - active.segmentStart : 0;
  const overdue = continuousMs >= BREAK_NUDGE_MS;
  const recent = sessions.slice(0, 4);
  const todayMin = todayPlayMinutes() + (active ? Math.round(playMs / 60000) : 0);
  const todaySessions = sessions.filter((s) => isToday(s.startedAt)).length + (active ? 1 : 0);

  return (
    <div className="space-y-4" data-testid="widget-gaming-body">
      {/* Today summary */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-md bg-muted/40 p-3">
          <p className="text-xs text-muted-foreground">Played today</p>
          <p className="text-xl font-bold font-mono" data-testid="text-gaming-today">{fmtMinutes(todayMin)}</p>
        </div>
        <div className="rounded-md bg-muted/40 p-3">
          <p className="text-xs text-muted-foreground">Sessions today</p>
          <p className="text-xl font-bold font-mono" data-testid="text-gaming-sessions">{todaySessions}</p>
        </div>
      </div>

      {/* Active session */}
      {active ? (
        <div className={`rounded-md border p-4 ${active.onBreak ? "border-chart-3/40 bg-chart-3/5" : overdue ? "border-orange-500/50 bg-orange-500/10" : "border-primary/30 bg-primary/5"}`}>
          {active.onBreak ? (
            <div className="space-y-3 text-center">
              <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <Coffee className="h-4 w-4 text-chart-3" /> On a break
              </div>
              <p className="font-mono text-4xl font-bold tracking-wider text-chart-3" data-testid="text-gaming-breaktime">{fmtClock(breakMs)}</p>
              <Button onClick={resumeSession} className="gap-2" data-testid="button-resume-gaming">
                <Play className="h-4 w-4" /> Resume Playing
              </Button>
            </div>
          ) : (
            <div className="space-y-3 text-center">
              <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <Gamepad2 className="h-4 w-4 text-primary" /> Playing · started {fmtTime(active.startedAt)}
              </div>
              <p className={`font-mono text-5xl font-bold tracking-wider ${overdue ? "text-orange-400" : "text-primary"}`} data-testid="text-gaming-playtime">{fmtClock(playMs)}</p>
              {overdue && (
                <p className="flex items-center justify-center gap-1.5 text-sm font-medium text-orange-400">
                  <AlarmClock className="h-4 w-4" /> An hour straight — time to move!
                </p>
              )}
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button variant="outline" onClick={takeBreak} className="gap-2" data-testid="button-take-break">
                  <Coffee className="h-4 w-4" /> Take a Break
                </Button>
                <Button variant="outline" onClick={endSession} className="gap-2" data-testid="button-end-gaming">
                  <Square className="h-4 w-4" /> End Session
                </Button>
              </div>
            </div>
          )}
          {active.breaks > 0 && (
            <p className="mt-3 text-center text-xs text-muted-foreground">
              {active.breaks} break{active.breaks > 1 ? "s" : ""} taken · {fmtMinutes(Math.round(breakMs / 60000))} resting
            </p>
          )}
        </div>
      ) : (
        <div className="rounded-md border border-dashed p-6 text-center">
          <Gamepad2 className="mx-auto mb-2 h-8 w-8 text-muted-foreground opacity-50" />
          <p className="mb-3 text-sm text-muted-foreground">Track your play time and remember to take breaks.</p>
          <Button onClick={startSession} className="gap-2" data-testid="button-start-gaming">
            <Play className="h-4 w-4" /> Start Gaming Session
          </Button>
        </div>
      )}

      {/* Recent sessions */}
      {recent.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-muted-foreground">Recent sessions</p>
          {recent.map((s) => (
            <div key={s.id} className="flex items-center gap-3 rounded-md bg-muted/30 p-2.5" data-testid={`gaming-session-${s.id}`}>
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/15">
                <Gamepad2 className="h-4 w-4 text-primary" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{fmtMinutes(s.playMinutes)} played</p>
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" /> {fmtTime(s.startedAt)}
                </p>
              </div>
              {s.breaks > 0 && <Badge variant="secondary">{s.breaks} break{s.breaks > 1 ? "s" : ""}</Badge>}
            </div>
          ))}
        </div>
      )}

      {/* Notifications */}
      {!notifOk && (
        <button onClick={requestNotifs} className="flex w-full items-center justify-center gap-1.5 rounded-md border border-dashed py-2 text-xs text-muted-foreground hover-elevate" data-testid="button-gaming-notifs">
          <BellOff className="h-3 w-3" /> Enable break reminders
        </button>
      )}
      {notifOk && (
        <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
          <Bell className="h-3 w-3 text-primary" /> Break reminders on
        </p>
      )}
    </div>
  );
}
