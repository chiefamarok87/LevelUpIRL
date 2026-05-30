import { useState, useEffect, useRef, useCallback } from "react";
import {
  Gamepad2, Briefcase, Dumbbell, CalendarCheck, BookOpen,
  Utensils, Moon, Plus, Trash2, Bell, BellOff, Play, Square,
  AlarmClock, ChevronDown, ChevronUp, Clock, Upload
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { parseIcs, todaysTimedEvents } from "@/lib/icsImport";

// Activity category definitions
const CATEGORIES = [
  { value: "gaming",      label: "Gaming",      icon: Gamepad2,     color: "text-chart-2",    bg: "bg-chart-2/15",    xp: 10 },
  { value: "work",        label: "Work",         icon: Briefcase,    color: "text-blue-400",   bg: "bg-blue-400/15",   xp: 30 },
  { value: "workout",     label: "Workout",      icon: Dumbbell,     color: "text-green-400",  bg: "bg-green-400/15",  xp: 40 },
  { value: "appointment", label: "Appointment",  icon: CalendarCheck, color: "text-yellow-400", bg: "bg-yellow-400/15", xp: 20 },
  { value: "study",       label: "Study",        icon: BookOpen,     color: "text-purple-400", bg: "bg-purple-400/15", xp: 35 },
  { value: "meal",        label: "Meal",         icon: Utensils,     color: "text-orange-400", bg: "bg-orange-400/15", xp: 15 },
  { value: "rest",        label: "Rest",         icon: Moon,         color: "text-indigo-400", bg: "bg-indigo-400/15", xp: 10 },
] as const;

type CategoryValue = typeof CATEGORIES[number]["value"];

interface ScheduledItem {
  id: string;
  title: string;
  category: CategoryValue;
  scheduledTime: string;   // "HH:MM"
  durationMinutes: number;
  note: string;
  createdAt: string;
}

interface ActiveTimer {
  itemId: string;
  endTime: number;
  title: string;
  category: CategoryValue;
}

const STORAGE_KEY  = "level-up-irl-life-schedule";
const TIMER_KEY    = "level-up-irl-life-timer";
const DAYS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

/* ── helpers ────────────────────────────── */
const load = <T,>(key: string, fallback: T): T => {
  try { return JSON.parse(localStorage.getItem(key) || "null") ?? fallback; }
  catch { return fallback; }
};
const save = (key: string, val: unknown) => localStorage.setItem(key, JSON.stringify(val));

function formatCountdown(ms: number) {
  if (ms <= 0) return "00:00:00";
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map(v => String(v).padStart(2, "0")).join(":");
}

function fmt12(time: string) {
  const [h, m] = time.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}

function fmtDur(mins: number) {
  const h = Math.floor(mins / 60), m = mins % 60;
  return h ? (m ? `${h}h ${m}m` : `${h}h`) : `${m}m`;
}

/* sort by scheduled time */
function sortByTime(items: ScheduledItem[]) {
  return [...items].sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime));
}

/* best-effort category from a calendar event title */
function guessCategory(title: string): CategoryValue {
  const t = title.toLowerCase();
  if (/(gym|workout|run|lift|yoga|exercise|fitness|training)/.test(t)) return "workout";
  if (/(game|gaming|raid|ranked|scrim|tournament|esports)/.test(t)) return "gaming";
  if (/(lunch|dinner|breakfast|meal|coffee|brunch)/.test(t)) return "meal";
  if (/(study|class|lecture|exam|homework|read|course)/.test(t)) return "study";
  if (/(sleep|rest|nap|break|relax)/.test(t)) return "rest";
  if (/(meeting|standup|stand-up|call|work|sync|interview|review|1:1)/.test(t)) return "work";
  return "appointment";
}

/* ── component ──────────────────────────── */
export default function LifeScheduler({ onTimerComplete }: { onTimerComplete?: (xp: number, category: string) => void } = {}) {
  const { toast } = useToast();
  const [items, setItems]             = useState<ScheduledItem[]>([]);
  const [activeTimer, setActiveTimer] = useState<ActiveTimer | null>(null);
  const [countdown, setCountdown]     = useState("00:00:00");
  const [showForm, setShowForm]       = useState(false);
  const [expanded, setExpanded]       = useState(true);
  const [notifOk, setNotifOk]         = useState(false);
  const [form, setForm] = useState<{
    title: string;
    category: CategoryValue;
    scheduledTime: string;
    durationMinutes: number;
    note: string;
  }>({ title: "", category: "work", scheduledTime: "", durationMinutes: 60, note: "" });
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  /* ── load on mount ── */
  useEffect(() => {
    setItems(load<ScheduledItem[]>(STORAGE_KEY, []));
    const t = load<ActiveTimer | null>(TIMER_KEY, null);
    if (t && t.endTime > Date.now()) setActiveTimer(t);
    else if (t) save(TIMER_KEY, null);
    if ("Notification" in window) setNotifOk(Notification.permission === "granted");
  }, []);

  /* ── tick ── */
  const tick = useCallback(() => {
    const t = load<ActiveTimer | null>(TIMER_KEY, null);
    if (!t) { setActiveTimer(null); setCountdown("00:00:00"); if (intervalRef.current) clearInterval(intervalRef.current); return; }
    const left = t.endTime - Date.now();
    if (left <= 0) {
      setActiveTimer(null); setCountdown("00:00:00"); save(TIMER_KEY, null);
      if (intervalRef.current) clearInterval(intervalRef.current);
      if ("Notification" in window && Notification.permission === "granted")
        new Notification(`${t.title} — time's up!`, { body: "Your scheduled session has ended. Great work staying on track!" });
      const cat = CATEGORIES.find(c => c.value === t.category);
      const bonusXP = cat ? cat.xp : 10;
      toast({ title: `${t.title} complete! +${bonusXP} XP`, description: "Session ended. Keep the momentum going!" });
      onTimerComplete?.(bonusXP, t.category);
    } else setCountdown(formatCountdown(left));
  }, [toast]);

  useEffect(() => {
    if (activeTimer) { tick(); intervalRef.current = setInterval(tick, 1000); }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [activeTimer, tick]);

  /* ── notifications ── */
  const requestNotifs = async () => {
    if (!("Notification" in window)) { toast({ title: "Not supported", variant: "destructive" }); return; }
    const r = await Notification.requestPermission();
    setNotifOk(r === "granted");
    if (r === "granted") toast({ title: "Alarm notifications enabled!" });
  };

  /* ── add item ── */
  const addItem = () => {
    if (!form.title.trim() || !form.scheduledTime) {
      toast({ title: "Please fill in a title and start time", variant: "destructive" }); return;
    }
    const item: ScheduledItem = {
      id: `item_${Date.now()}`,
      title: form.title.trim(),
      category: form.category,
      scheduledTime: form.scheduledTime,
      durationMinutes: Math.max(5, form.durationMinutes),
      note: form.note.trim(),
      createdAt: new Date().toISOString(),
    };
    const updated = [...items, item];
    setItems(updated); save(STORAGE_KEY, updated);
    setForm({ title: "", category: "work", scheduledTime: "", durationMinutes: 60, note: "" });
    setShowForm(false);
    toast({ title: "Scheduled!", description: `"${item.title}" added to your day.` });
  };

  /* ── import .ics (Google / Outlook calendar export) ── */
  const handleIcsFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const events = todaysTimedEvents(parseIcs(text));
      if (events.length === 0) {
        toast({ title: "No events for today", description: "We didn't find any timed events scheduled for today in that file." });
        return;
      }
      const imported: ScheduledItem[] = events.map((ev, i) => {
        const hh = String(ev.start.getHours()).padStart(2, "0");
        const mm = String(ev.start.getMinutes()).padStart(2, "0");
        const durationMinutes = ev.end ? Math.max(5, Math.round((ev.end.getTime() - ev.start.getTime()) / 60000)) : 60;
        return {
          id: `ics_${Date.now()}_${i}`,
          title: ev.title,
          category: guessCategory(ev.title),
          scheduledTime: `${hh}:${mm}`,
          durationMinutes,
          note: "Imported from calendar",
          createdAt: new Date().toISOString(),
        };
      });
      const updated = [...items, ...imported];
      setItems(updated); save(STORAGE_KEY, updated);
      setExpanded(true);
      toast({ title: `Imported ${imported.length} event${imported.length > 1 ? "s" : ""}`, description: "Today's calendar events were added to your schedule." });
    } catch {
      toast({ title: "Couldn't read that file", description: "Make sure it's a valid .ics calendar export.", variant: "destructive" });
    } finally {
      e.target.value = "";
    }
  };

  /* ── delete ── */
  const removeItem = (id: string) => {
    const updated = items.filter(i => i.id !== id);
    setItems(updated); save(STORAGE_KEY, updated);
  };

  /* ── timer controls ── */
  const startTimer = (item: ScheduledItem) => {
    const t: ActiveTimer = { itemId: item.id, endTime: Date.now() + item.durationMinutes * 60_000, title: item.title, category: item.category };
    setActiveTimer(t); save(TIMER_KEY, t);
    toast({ title: "Timer started!", description: `${fmtDur(item.durationMinutes)} on the clock for "${item.title}".` });
  };

  const stopTimer = () => {
    setActiveTimer(null); save(TIMER_KEY, null); setCountdown("00:00:00");
    if (intervalRef.current) clearInterval(intervalRef.current);
  };

  /* ── derived ── */
  const sorted       = sortByTime(items);
  const timerActive  = !!activeTimer;
  const isUrgent     = activeTimer ? (activeTimer.endTime - Date.now()) < 5 * 60_000 : false;
  const activeCat    = activeTimer ? CATEGORIES.find(c => c.value === activeTimer.category) : null;

  const getCat = (val: CategoryValue) => CATEGORIES.find(c => c.value === val)!;

  /* ── render ── */
  return (
    <Card className="p-6">
      <div className="space-y-5">

        {/* Header */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <button
            className="flex items-center gap-3 text-left"
            onClick={() => setExpanded(e => !e)}
            data-testid="button-toggle-schedule"
          >
            <div className="w-10 h-10 rounded-lg bg-primary/15 flex items-center justify-center shrink-0">
              <CalendarCheck className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="text-lg font-semibold flex items-center gap-2">
                Life Schedule
                {items.length > 0 && <Badge variant="secondary">{items.length}</Badge>}
              </h3>
              <p className="text-sm text-muted-foreground">Gaming, work, workouts & more</p>
            </div>
            {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground ml-1" /> : <ChevronDown className="w-4 h-4 text-muted-foreground ml-1" />}
          </button>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost" size="icon"
              onClick={notifOk ? undefined : requestNotifs}
              data-testid="button-notifications"
              title={notifOk ? "Notifications enabled" : "Enable alarm notifications"}
            >
              {notifOk ? <Bell className="w-4 h-4 text-primary" /> : <BellOff className="w-4 h-4 text-muted-foreground" />}
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".ics,text/calendar"
              className="hidden"
              onChange={handleIcsFile}
              data-testid="input-ics-file"
            />
            <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}
              data-testid="button-import-calendar" className="gap-2" title="Import a Google or Outlook calendar (.ics)">
              <Upload className="w-4 h-4" /> Import
            </Button>
            <Button variant="outline" size="sm" onClick={() => { setShowForm(s => !s); setExpanded(true); }}
              data-testid="button-add-event" className="gap-2">
              <Plus className="w-4 h-4" /> Add Event
            </Button>
          </div>
        </div>

        {expanded && (
          <>
            {/* Active Timer */}
            {timerActive && activeCat && (
              <div className={`rounded-xl p-4 text-center space-y-2 border ${isUrgent ? "border-orange-500/50 bg-orange-500/10" : "border-primary/30 bg-primary/5"}`}>
                <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                  <AlarmClock className="w-4 h-4" />
                  <activeCat.icon className={`w-4 h-4 ${activeCat.color}`} />
                  <span>Now: <strong>{activeTimer!.title}</strong></span>
                </div>
                <div className={`text-5xl font-mono font-bold tracking-wider ${isUrgent ? "text-orange-400" : "text-primary"}`}
                  data-testid="text-countdown">
                  {countdown}
                </div>
                {isUrgent && <p className="text-sm text-orange-400 font-medium">Less than 5 minutes remaining!</p>}
                <Button variant="outline" size="sm" onClick={stopTimer} data-testid="button-stop-timer" className="gap-2 mt-1">
                  <Square className="w-3 h-3" /> End Session
                </Button>
              </div>
            )}

            {/* Add Form */}
            {showForm && (
              <div className="rounded-xl border p-4 space-y-4 bg-muted/30">
                <h4 className="text-sm font-semibold">New Event</h4>

                {/* Category pills */}
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map(cat => {
                    const Icon = cat.icon;
                    const sel = form.category === cat.value;
                    return (
                      <button
                        key={cat.value}
                        onClick={() => setForm(f => ({ ...f, category: cat.value }))}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors
                          ${sel ? `${cat.bg} ${cat.color} border-current` : "border-border text-muted-foreground hover-elevate"}`}
                        data-testid={`button-category-${cat.value}`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {cat.label}
                      </button>
                    );
                  })}
                </div>

                <Input
                  placeholder={`Event title (e.g. ${form.category === "gaming" ? "Ranked session" : form.category === "workout" ? "Leg day at the gym" : "Team standup"})`}
                  value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  data-testid="input-event-title"
                />

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">Start time</label>
                    <Input type="time" value={form.scheduledTime}
                      onChange={e => setForm(f => ({ ...f, scheduledTime: e.target.value }))}
                      data-testid="input-event-time" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">Duration (minutes)</label>
                    <Input type="number" min={5} max={720} value={form.durationMinutes}
                      onChange={e => setForm(f => ({ ...f, durationMinutes: Number(e.target.value) }))}
                      data-testid="input-event-duration" />
                  </div>
                </div>

                <Input
                  placeholder="Note (optional)"
                  value={form.note}
                  onChange={e => setForm(f => ({ ...f, note: e.target.value }))}
                  data-testid="input-event-note"
                />

                <div className="flex gap-2 justify-end">
                  <Button variant="ghost" size="sm" onClick={() => setShowForm(false)}>Cancel</Button>
                  <Button size="sm" onClick={addItem} data-testid="button-save-event">Save Event</Button>
                </div>
              </div>
            )}

            {/* Schedule list */}
            {sorted.length === 0 && !showForm ? (
              <div className="text-center py-8 space-y-2 text-muted-foreground">
                <CalendarCheck className="w-8 h-8 mx-auto opacity-40" />
                <p className="text-sm">Your day is wide open.</p>
                <p className="text-xs">Add gaming sessions, workouts, work blocks, meals — anything you want to stay on top of.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {sorted.map(item => {
                  const cat = getCat(item.category);
                  const Icon = cat.icon;
                  const running = activeTimer?.itemId === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`flex items-center gap-3 p-3 rounded-lg hover-elevate ${running ? "ring-1 ring-primary/40 bg-primary/5" : "bg-muted/40"}`}
                      data-testid={`event-${item.id}`}
                    >
                      {/* Category icon */}
                      <div className={`w-9 h-9 rounded-lg ${cat.bg} flex items-center justify-center shrink-0`}>
                        <Icon className={`w-4 h-4 ${cat.color}`} />
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-sm">{item.title}</span>
                          {running && (
                            <Badge className="text-xs gap-1 py-0">
                              <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse inline-block" />
                              Live
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <Clock className="w-3 h-3" />{fmt12(item.scheduledTime)}
                          </span>
                          <span className="text-xs text-muted-foreground">{fmtDur(item.durationMinutes)}</span>
                          <span className={`text-xs font-medium ${cat.color}`}>{cat.label}</span>
                        </div>
                        {item.note && <p className="text-xs text-muted-foreground/70 mt-0.5 truncate">{item.note}</p>}
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-1 shrink-0">
                        {running ? (
                          <Button size="icon" variant="ghost" onClick={stopTimer} data-testid={`button-stop-${item.id}`}>
                            <Square className="w-4 h-4 text-orange-400" />
                          </Button>
                        ) : (
                          <Button size="icon" variant="ghost" onClick={() => startTimer(item)}
                            disabled={timerActive} data-testid={`button-start-${item.id}`} title="Start timer">
                            <Play className="w-4 h-4 text-primary" />
                          </Button>
                        )}
                        <Button size="icon" variant="ghost" onClick={() => removeItem(item.id)}
                          data-testid={`button-delete-${item.id}`}>
                          <Trash2 className="w-4 h-4 text-muted-foreground" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Notification nudge */}
            {!notifOk && items.length > 0 && (
              <button
                onClick={requestNotifs}
                className="w-full text-xs text-muted-foreground text-center py-2 rounded-lg border border-dashed hover-elevate"
                data-testid="button-enable-notifications"
              >
                <Bell className="w-3 h-3 inline mr-1" />
                Enable alarms so you hear it when any session ends
              </button>
            )}

            {/* XP hint */}
            {items.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {CATEGORIES.map(cat => (
                  <span key={cat.value} className={`text-xs px-2 py-1 rounded-full ${cat.bg} ${cat.color}`}>
                    {cat.label} +{cat.xp}XP
                  </span>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </Card>
  );
}
