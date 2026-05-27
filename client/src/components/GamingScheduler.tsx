import { useState, useEffect, useRef, useCallback } from "react";
import { Gamepad2, Clock, Plus, Trash2, Bell, BellOff, Play, Square, AlarmClock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

interface GamingSession {
  id: string;
  name: string;
  scheduledTime: string; // "HH:MM" format
  durationMinutes: number;
  createdAt: string;
}

interface ActiveTimer {
  sessionId: string;
  endTime: number; // timestamp
  sessionName: string;
}

const STORAGE_KEY = "level-up-irl-gaming-sessions";
const TIMER_KEY = "level-up-irl-active-timer";

function getSessions(): GamingSession[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveSessions(sessions: GamingSession[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
}

function getActiveTimer(): ActiveTimer | null {
  try {
    const stored = localStorage.getItem(TIMER_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

function saveActiveTimer(timer: ActiveTimer | null) {
  if (timer) {
    localStorage.setItem(TIMER_KEY, JSON.stringify(timer));
  } else {
    localStorage.removeItem(TIMER_KEY);
  }
}

function formatCountdown(ms: number): string {
  if (ms <= 0) return "00:00:00";
  const totalSecs = Math.floor(ms / 1000);
  const h = Math.floor(totalSecs / 3600);
  const m = Math.floor((totalSecs % 3600) / 60);
  const s = totalSecs % 60;
  return [h, m, s].map(v => String(v).padStart(2, "0")).join(":");
}

export default function GamingScheduler() {
  const { toast } = useToast();
  const [sessions, setSessions] = useState<GamingSession[]>([]);
  const [activeTimer, setActiveTimer] = useState<ActiveTimer | null>(null);
  const [countdown, setCountdown] = useState("00:00:00");
  const [showForm, setShowForm] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [form, setForm] = useState({ name: "", scheduledTime: "", durationMinutes: 120 });
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Load persisted state
  useEffect(() => {
    setSessions(getSessions());
    const timer = getActiveTimer();
    if (timer && timer.endTime > Date.now()) {
      setActiveTimer(timer);
    } else if (timer) {
      saveActiveTimer(null); // expired, clear it
    }

    // Check notification permission
    if ("Notification" in window) {
      setNotificationsEnabled(Notification.permission === "granted");
    }
  }, []);

  // Countdown tick
  const tick = useCallback(() => {
    const timer = getActiveTimer();
    if (!timer) {
      setActiveTimer(null);
      setCountdown("00:00:00");
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }

    const remaining = timer.endTime - Date.now();
    if (remaining <= 0) {
      setActiveTimer(null);
      setCountdown("00:00:00");
      saveActiveTimer(null);
      if (intervalRef.current) clearInterval(intervalRef.current);
      // Alarm!
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification("Gaming Time's Up!", {
          body: `Your "${timer.sessionName}" session has ended. Time to take a break and earn some IRL XP!`,
          icon: "/favicon.ico",
        });
      }
      toast({
        title: "Gaming session over!",
        description: `Your "${timer.sessionName}" session ended. Nice discipline!`,
      });
    } else {
      setCountdown(formatCountdown(remaining));
    }
  }, [toast]);

  useEffect(() => {
    if (activeTimer) {
      tick();
      intervalRef.current = setInterval(tick, 1000);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [activeTimer, tick]);

  const requestNotifications = async () => {
    if (!("Notification" in window)) {
      toast({ title: "Notifications not supported", description: "Your browser doesn't support notifications.", variant: "destructive" });
      return;
    }
    const result = await Notification.requestPermission();
    setNotificationsEnabled(result === "granted");
    if (result === "granted") {
      toast({ title: "Notifications enabled!", description: "You'll get an alarm when your gaming session ends." });
    }
  };

  const addSession = () => {
    if (!form.name.trim() || !form.scheduledTime) {
      toast({ title: "Fill in all fields", variant: "destructive" });
      return;
    }
    const session: GamingSession = {
      id: `session_${Date.now()}`,
      name: form.name.trim(),
      scheduledTime: form.scheduledTime,
      durationMinutes: form.durationMinutes,
      createdAt: new Date().toISOString(),
    };
    const updated = [...sessions, session];
    setSessions(updated);
    saveSessions(updated);
    setForm({ name: "", scheduledTime: "", durationMinutes: 120 });
    setShowForm(false);
    toast({ title: "Session scheduled!", description: `"${session.name}" added to your gaming schedule.` });
  };

  const deleteSession = (id: string) => {
    const updated = sessions.filter(s => s.id !== id);
    setSessions(updated);
    saveSessions(updated);
  };

  const startTimer = (session: GamingSession) => {
    const endTime = Date.now() + session.durationMinutes * 60 * 1000;
    const timer: ActiveTimer = { sessionId: session.id, endTime, sessionName: session.name };
    setActiveTimer(timer);
    saveActiveTimer(timer);
    toast({ title: "Timer started!", description: `${session.durationMinutes} minutes on the clock for "${session.name}". Game on!` });
  };

  const stopTimer = () => {
    setActiveTimer(null);
    saveActiveTimer(null);
    setCountdown("00:00:00");
    if (intervalRef.current) clearInterval(intervalRef.current);
    toast({ title: "Timer stopped." });
  };

  const formatScheduledTime = (time: string) => {
    const [h, m] = time.split(":").map(Number);
    const ampm = h >= 12 ? "PM" : "AM";
    const hour = h % 12 || 12;
    return `${hour}:${String(m).padStart(2, "0")} ${ampm}`;
  };

  const formatDuration = (mins: number) => {
    if (mins < 60) return `${mins}m`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m ? `${h}h ${m}m` : `${h}h`;
  };

  const isTimerActive = !!activeTimer;
  const timerIsUrgent = activeTimer ? (activeTimer.endTime - Date.now()) < 5 * 60 * 1000 : false;

  return (
    <Card className="p-6">
      <div className="space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-chart-2/20 flex items-center justify-center">
              <Gamepad2 className="w-5 h-5 text-chart-2" />
            </div>
            <div>
              <h3 className="text-lg font-semibold">Gaming Schedule</h3>
              <p className="text-sm text-muted-foreground">Plan sessions, stay in control</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={notificationsEnabled ? undefined : requestNotifications}
              data-testid="button-notifications"
              title={notificationsEnabled ? "Alarm notifications on" : "Enable alarm notifications"}
            >
              {notificationsEnabled ? (
                <Bell className="w-4 h-4 text-primary" />
              ) : (
                <BellOff className="w-4 h-4 text-muted-foreground" />
              )}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowForm(!showForm)}
              data-testid="button-add-session"
              className="gap-2"
            >
              <Plus className="w-4 h-4" />
              Schedule
            </Button>
          </div>
        </div>

        {/* Active Timer */}
        {isTimerActive && (
          <div className={`rounded-xl p-4 text-center space-y-2 border ${timerIsUrgent ? "border-orange-500/50 bg-orange-500/10" : "border-primary/30 bg-primary/5"}`}>
            <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <AlarmClock className="w-4 h-4" />
              <span>Playing: <strong>{activeTimer.sessionName}</strong></span>
            </div>
            <div className={`text-5xl font-mono font-bold tracking-wider ${timerIsUrgent ? "text-orange-400" : "text-primary"}`}
              data-testid="text-countdown">
              {countdown}
            </div>
            {timerIsUrgent && (
              <p className="text-sm text-orange-400 font-medium">Less than 5 minutes left!</p>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={stopTimer}
              data-testid="button-stop-timer"
              className="gap-2 mt-1"
            >
              <Square className="w-3 h-3" />
              End Session
            </Button>
          </div>
        )}

        {/* Add Session Form */}
        {showForm && (
          <div className="rounded-xl border p-4 space-y-3 bg-muted/30">
            <h4 className="text-sm font-semibold">New Gaming Session</h4>
            <div className="space-y-2">
              <Input
                placeholder="Session name (e.g. Ranked matches, Story mode)"
                value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                data-testid="input-session-name"
              />
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Start time</label>
                  <Input
                    type="time"
                    value={form.scheduledTime}
                    onChange={e => setForm(f => ({ ...f, scheduledTime: e.target.value }))}
                    data-testid="input-session-time"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Duration (minutes)</label>
                  <Input
                    type="number"
                    min={15}
                    max={480}
                    value={form.durationMinutes}
                    onChange={e => setForm(f => ({ ...f, durationMinutes: Number(e.target.value) }))}
                    data-testid="input-session-duration"
                  />
                </div>
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="ghost" size="sm" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
              <Button size="sm" onClick={addSession} data-testid="button-save-session">
                Add Session
              </Button>
            </div>
          </div>
        )}

        {/* Sessions list */}
        {sessions.length === 0 && !showForm ? (
          <div className="text-center py-6 text-muted-foreground space-y-2">
            <Gamepad2 className="w-8 h-8 mx-auto opacity-40" />
            <p className="text-sm">No gaming sessions scheduled yet.</p>
            <p className="text-xs">Schedule your play time and we'll alarm you when it's over!</p>
          </div>
        ) : (
          <div className="space-y-2">
            {sessions.map((session) => {
              const isThisRunning = activeTimer?.sessionId === session.id;
              return (
                <div
                  key={session.id}
                  className="flex items-center gap-3 p-3 rounded-lg bg-muted/40 hover-elevate"
                  data-testid={`session-${session.id}`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm truncate">{session.name}</span>
                      {isThisRunning && (
                        <Badge className="text-xs gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse inline-block" />
                          Live
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-0.5">
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatScheduledTime(session.scheduledTime)}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatDuration(session.durationMinutes)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {isThisRunning ? (
                      <Button size="icon" variant="ghost" onClick={stopTimer} data-testid={`button-stop-${session.id}`}>
                        <Square className="w-4 h-4 text-orange-400" />
                      </Button>
                    ) : (
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => startTimer(session)}
                        disabled={isTimerActive}
                        data-testid={`button-start-${session.id}`}
                        title="Start countdown"
                      >
                        <Play className="w-4 h-4 text-primary" />
                      </Button>
                    )}
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => deleteSession(session.id)}
                      data-testid={`button-delete-${session.id}`}
                    >
                      <Trash2 className="w-4 h-4 text-muted-foreground" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {!notificationsEnabled && sessions.length > 0 && (
          <button
            onClick={requestNotifications}
            className="w-full text-xs text-muted-foreground text-center py-2 rounded-lg border border-dashed hover-elevate"
            data-testid="button-enable-notifications"
          >
            <Bell className="w-3 h-3 inline mr-1" />
            Enable alarm notifications so you hear it when time's up
          </button>
        )}
      </div>
    </Card>
  );
}
