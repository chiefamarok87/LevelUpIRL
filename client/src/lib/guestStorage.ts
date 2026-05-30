// Guest mode using localStorage for unauthenticated users
import { defaultPlayerSpace } from "@shared/playerSpaceCatalog";

type QuestType = "daily" | "side" | "boss";

interface GuestUser {
  totalXP: number;
  currentLevel: number;
  currentStreak: number;
  gold: number;
  lastCheckDate: string;
  firstName: string;
  inRecoveryMode: boolean;
  recoveryUntil: string;
}

interface GuestHabit {
  id: string;
  title: string;
  xpValue: number;
  icon: string;
  questType: QuestType;
}

interface GuestCompletion {
  id: string;
  habitId: string;
  completedDate: string;
  xpEarned: number;
}

interface GuestMood {
  id: string;
  mood: string;
  emotionalXP: number;
  moodDate: string;
}

interface GuestReflection {
  id: string;
  content: string;
  reflectionDate: string;
}

interface GuestData {
  user: GuestUser;
  habits: GuestHabit[];
  completions: GuestCompletion[];
  moods: GuestMood[];
  reflections: GuestReflection[];
}

export interface GuestAvatarConfig {
  avatarName: string;
  bodyType: string;
  height: string;
  skinTone: string;
  hairStyle: string;
  hairColor: string;
  eyeColor: string;
  eyeStyle: string;
  eyebrowStyle: string;
  noseStyle: string;
  mouthStyle: string;
  facialHair: string;
  equippedTop: string | null;
  equippedBottom: string | null;
  equippedFootwear: string | null;
  equippedHeadwear: string | null;
  equippedAccessory: string | null;
  equippedMask: string | null;
  equippedBack: string | null;
  equippedEffect: string | null;
  equippedEmote: string | null;
}

const GUEST_KEY    = 'level-up-irl-guest-data';
const AVATAR_KEY   = 'level-up-irl-avatar';
const ITEMS_KEY    = 'level-up-irl-owned-items';

// ── Core data helpers ──────────────────────────────────────────────────

function getGuestData(): GuestData {
  const stored = localStorage.getItem(GUEST_KEY);
  if (stored) {
    const parsed = JSON.parse(stored);
    if (parsed.user.inRecoveryMode === undefined) parsed.user.inRecoveryMode = false;
    if (parsed.user.recoveryUntil  === undefined) parsed.user.recoveryUntil  = '';
    if (parsed.user.gold           === undefined) parsed.user.gold           = 0;
    if (parsed.habits) {
      parsed.habits = parsed.habits.map((h: any) => ({ questType: 'daily', ...h }));
    }
    return parsed;
  }
  return {
    user: {
      totalXP: 0, currentLevel: 1, currentStreak: 0, gold: 0,
      lastCheckDate: '', firstName: 'Guest',
      inRecoveryMode: false, recoveryUntil: '',
    },
    habits: [], completions: [], moods: [], reflections: [],
  };
}

function saveGuestData(data: GuestData) {
  localStorage.setItem(GUEST_KEY, JSON.stringify(data));
}

// ── User ──────────────────────────────────────────────────────────────

export function getGuestUser(): GuestUser {
  return getGuestData().user;
}

export function updateGuestUser(updates: Partial<GuestUser>) {
  const data = getGuestData();
  data.user = { ...data.user, ...updates };
  saveGuestData(data);
  return data.user;
}

export function checkGuestStreak(): GuestUser {
  const data = getGuestData();
  const today = new Date().toISOString().split('T')[0];
  const lastCheck = data.user.lastCheckDate;

  if (lastCheck === today) return data.user;

  const daysBetween = (a: string, b: string) => {
    if (!a) return 99;
    return Math.floor((new Date(b).getTime() - new Date(a).getTime()) / (1000 * 60 * 60 * 24));
  };

  const diff = daysBetween(lastCheck, today);

  if (!lastCheck) {
    data.user.currentStreak = 1;
    data.user.inRecoveryMode = false;
    data.user.recoveryUntil = '';
  } else if (diff === 1) {
    if (data.user.inRecoveryMode) {
      data.user.inRecoveryMode = false;
      data.user.recoveryUntil = '';
    } else {
      data.user.currentStreak += 1;
    }
  } else if (diff === 2 && !data.user.inRecoveryMode) {
    data.user.inRecoveryMode = true;
    data.user.recoveryUntil = today;
  } else {
    data.user.currentStreak = 1;
    data.user.inRecoveryMode = false;
    data.user.recoveryUntil = '';
  }

  data.user.lastCheckDate = today;
  saveGuestData(data);
  return data.user;
}

export function awardGuestBonusXP(xp: number): GuestUser {
  const data = getGuestData();
  data.user.totalXP += xp;
  data.user.currentLevel = Math.floor(data.user.totalXP / 1000) + 1;
  data.user.gold += 5;
  saveGuestData(data);
  return data.user;
}

export function awardGuestGold(amount: number): GuestUser {
  const data = getGuestData();
  data.user.gold = (data.user.gold || 0) + amount;
  saveGuestData(data);
  return data.user;
}

export function spendGuestGold(amount: number): GuestUser {
  const data = getGuestData();
  if (data.user.gold < amount) throw new Error("Not enough gold");
  data.user.gold -= amount;
  saveGuestData(data);
  return data.user;
}

// ── Habits ────────────────────────────────────────────────────────────

export function getGuestHabits(): GuestHabit[] {
  return getGuestData().habits;
}

export function createGuestHabit(habit: Omit<GuestHabit, 'id'>): GuestHabit {
  const data = getGuestData();
  const newHabit: GuestHabit = { id: `habit_${Date.now()}`, ...habit };
  data.habits.push(newHabit);
  saveGuestData(data);
  return newHabit;
}

export function deleteGuestHabit(id: string) {
  const data = getGuestData();
  data.habits = data.habits.filter(h => h.id !== id);
  data.completions = data.completions.filter(c => c.habitId !== id);
  saveGuestData(data);
}

// ── Completions ───────────────────────────────────────────────────────

export function getGuestCompletions(date: string): GuestCompletion[] {
  return getGuestData().completions.filter(c => c.completedDate === date);
}

export function getGuestCompletionHistory(days: number): GuestCompletion[] {
  const data = getGuestData();
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  const cutoffStr = cutoff.toISOString().split('T')[0];
  return data.completions.filter(c => c.completedDate >= cutoffStr);
}

export function createGuestCompletion(completion: Omit<GuestCompletion, 'id'>): GuestCompletion {
  const data = getGuestData();
  const newCompletion: GuestCompletion = { id: `completion_${Date.now()}`, ...completion };
  data.completions.push(newCompletion);
  data.user.totalXP += completion.xpEarned;
  data.user.currentLevel = Math.floor(data.user.totalXP / 1000) + 1;
  data.user.gold = (data.user.gold || 0) + Math.max(1, Math.ceil(completion.xpEarned / 10));
  saveGuestData(data);
  return newCompletion;
}

export function deleteGuestCompletion(habitId: string, date: string) {
  const data = getGuestData();
  const completion = data.completions.find(c => c.habitId === habitId && c.completedDate === date);
  if (completion) {
    data.user.totalXP = Math.max(0, data.user.totalXP - completion.xpEarned);
    data.user.currentLevel = Math.floor(data.user.totalXP / 1000) + 1;
    data.user.gold = Math.max(0, (data.user.gold || 0) - Math.max(1, Math.ceil(completion.xpEarned / 10)));
  }
  data.completions = data.completions.filter(c => !(c.habitId === habitId && c.completedDate === date));
  saveGuestData(data);
}

// ── Moods ─────────────────────────────────────────────────────────────

export function getGuestMood(date: string): GuestMood | undefined {
  return getGuestData().moods.find(m => m.moodDate === date);
}

export function getRecentGuestMoods(days: number = 7): GuestMood[] {
  const data = getGuestData();
  const today = new Date();
  const result: GuestMood[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const mood = data.moods.find(m => m.moodDate === dateStr);
    if (mood) result.push(mood);
  }
  return result;
}

export function saveGuestMood(mood: Omit<GuestMood, 'id'>): GuestMood {
  const data = getGuestData();
  data.moods = data.moods.filter(m => m.moodDate !== mood.moodDate);
  const newMood: GuestMood = { id: `mood_${Date.now()}`, ...mood };
  data.moods.push(newMood);
  data.user.totalXP += mood.emotionalXP;
  data.user.currentLevel = Math.floor(data.user.totalXP / 1000) + 1;
  data.user.gold = (data.user.gold || 0) + 2;
  saveGuestData(data);
  return newMood;
}

// ── Reflections ───────────────────────────────────────────────────────

export function getGuestReflection(date: string): GuestReflection | undefined {
  return getGuestData().reflections.find(r => r.reflectionDate === date);
}

export function getRecentGuestReflections(days: number = 7): GuestReflection[] {
  const data = getGuestData();
  const today = new Date();
  const result: GuestReflection[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const reflection = data.reflections.find(r => r.reflectionDate === dateStr);
    if (reflection) result.push(reflection);
  }
  return result;
}

export function saveGuestReflection(reflection: Omit<GuestReflection, 'id'>): GuestReflection {
  const data = getGuestData();
  data.reflections = data.reflections.filter(r => r.reflectionDate !== reflection.reflectionDate);
  const newReflection: GuestReflection = { id: `reflection_${Date.now()}`, ...reflection };
  data.reflections.push(newReflection);
  saveGuestData(data);
  return newReflection;
}

// ── Avatar ────────────────────────────────────────────────────────────

const DEFAULT_AVATAR: GuestAvatarConfig = {
  avatarName: 'Hero',
  bodyType: 'average', height: 'medium', skinTone: 'tone-08',
  hairStyle: 'short', hairColor: 'brown', eyeColor: 'brown',
  eyeStyle: 'round', eyebrowStyle: 'natural', noseStyle: 'soft', mouthStyle: 'smile', facialHair: 'none',
  equippedTop: null, equippedBottom: null, equippedFootwear: null, equippedHeadwear: null,
  equippedAccessory: null, equippedMask: null, equippedBack: null, equippedEffect: null, equippedEmote: null,
};

export function getGuestAvatarConfig(): GuestAvatarConfig {
  const stored = localStorage.getItem(AVATAR_KEY);
  if (stored) {
    try { return { ...DEFAULT_AVATAR, ...JSON.parse(stored) }; } catch { return DEFAULT_AVATAR; }
  }
  return { ...DEFAULT_AVATAR };
}

export function saveGuestAvatarConfig(config: Partial<GuestAvatarConfig>): GuestAvatarConfig {
  const current = getGuestAvatarConfig();
  const updated = { ...current, ...config };
  localStorage.setItem(AVATAR_KEY, JSON.stringify(updated));
  return updated;
}

export function getGuestOwnedItems(): string[] {
  const stored = localStorage.getItem(ITEMS_KEY);
  if (stored) { try { return JSON.parse(stored); } catch { return []; } }
  return [];
}

export function guestPurchaseItem(itemId: string, goldCost: number): { user: GuestUser; items: string[] } {
  const user = spendGuestGold(goldCost);
  const items = getGuestOwnedItems();
  if (!items.includes(itemId)) {
    items.push(itemId);
    localStorage.setItem(ITEMS_KEY, JSON.stringify(items));
  }
  return { user, items };
}

// ── Player Space ──────────────────────────────────────────────────────
const SPACE_KEY = 'level-up-irl-player-space';

export function getGuestPlayerSpace() {
  const base = defaultPlayerSpace();
  const stored = localStorage.getItem(SPACE_KEY);
  if (stored) {
    try { return { ...base, ...JSON.parse(stored) }; } catch { return base; }
  }
  return base;
}

export function saveGuestPlayerSpace(config: Record<string, unknown>) {
  const current = getGuestPlayerSpace();
  const updated = { ...current, ...config };
  localStorage.setItem(SPACE_KEY, JSON.stringify(updated));
  return updated;
}

export function exportGuestData(): GuestData {
  return getGuestData();
}

export function clearGuestData() {
  localStorage.removeItem(GUEST_KEY);
  localStorage.removeItem(AVATAR_KEY);
  localStorage.removeItem(ITEMS_KEY);
  localStorage.removeItem(SPACE_KEY);
}
