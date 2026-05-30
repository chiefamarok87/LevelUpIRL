// Client-side gaming session log. Consistent with the LifeScheduler pattern
// (localStorage, no backend) so it works for guests and authed users alike.

export interface GamingSession {
  id: string;
  startedAt: string; // ISO
  endedAt: string; // ISO
  playMinutes: number;
  breaks: number;
  breakMinutes: number;
}

export interface ActiveGaming {
  startedAt: string; // ISO when the session began
  playMs: number; // finalized play time from completed segments
  segmentStart: number | null; // epoch ms of the current playing segment (null while on break)
  onBreak: boolean;
  breakStart: number | null; // epoch ms the current break began
  breakMs: number; // finalized break time
  breaks: number;
}

const KEY_SESSIONS = "level-up-irl-gaming-sessions";
const KEY_ACTIVE = "level-up-irl-gaming-active";

function read<T>(key: string, fallback: T): T {
  try {
    return (JSON.parse(localStorage.getItem(key) || "null") as T) ?? fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function loadSessions(): GamingSession[] {
  return read<GamingSession[]>(KEY_SESSIONS, []);
}
export function saveSessions(list: GamingSession[]) {
  write(KEY_SESSIONS, list);
}
export function addSession(session: GamingSession) {
  const list = loadSessions();
  saveSessions([session, ...list].slice(0, 50));
}

export function loadActive(): ActiveGaming | null {
  return read<ActiveGaming | null>(KEY_ACTIVE, null);
}
export function saveActive(active: ActiveGaming) {
  write(KEY_ACTIVE, active);
}
export function clearActive() {
  localStorage.removeItem(KEY_ACTIVE);
}

export function isToday(iso: string): boolean {
  const d = new Date(iso);
  const now = new Date();
  return d.toDateString() === now.toDateString();
}

export function currentPlayMs(active: ActiveGaming, now: number): number {
  return active.playMs + (active.segmentStart != null ? now - active.segmentStart : 0);
}
export function currentBreakMs(active: ActiveGaming, now: number): number {
  return active.breakMs + (active.breakStart != null ? now - active.breakStart : 0);
}

// Total minutes played today across saved sessions (excludes any live session).
export function todayPlayMinutes(): number {
  return loadSessions()
    .filter((s) => isToday(s.startedAt))
    .reduce((sum, s) => sum + s.playMinutes, 0);
}

export function fmtMinutes(min: number): string {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  if (h && m) return `${h}h ${m}m`;
  if (h) return `${h}h`;
  return `${m}m`;
}

export function fmtClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
}
