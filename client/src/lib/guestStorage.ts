// Guest mode using localStorage for unauthenticated users

type QuestType = "daily" | "side" | "boss";

interface GuestUser {
  totalXP: number;
  currentLevel: number;
  currentStreak: number;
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

const GUEST_STORAGE_KEY = 'level-up-irl-guest-data';

function getGuestData(): GuestData {
  const stored = localStorage.getItem(GUEST_STORAGE_KEY);
  if (stored) {
    const parsed = JSON.parse(stored);
    // Migrate old data that might not have new fields
    if (parsed.user.inRecoveryMode === undefined) parsed.user.inRecoveryMode = false;
    if (parsed.user.recoveryUntil === undefined) parsed.user.recoveryUntil = '';
    if (parsed.habits) {
      parsed.habits = parsed.habits.map((h: any) => ({
        questType: 'daily',
        ...h,
      }));
    }
    return parsed;
  }

  return {
    user: {
      totalXP: 0,
      currentLevel: 1,
      currentStreak: 0,
      lastCheckDate: '',
      firstName: 'Guest',
      inRecoveryMode: false,
      recoveryUntil: '',
    },
    habits: [],
    completions: [],
    moods: [],
    reflections: [],
  };
}

function saveGuestData(data: GuestData) {
  localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(data));
}

// User operations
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

  if (lastCheck === today) {
    return data.user;
  }

  const daysBetween = (a: string, b: string) => {
    if (!a) return 99;
    return Math.floor((new Date(b).getTime() - new Date(a).getTime()) / (1000 * 60 * 60 * 24));
  };

  const diff = daysBetween(lastCheck, today);

  if (!lastCheck || lastCheck === '') {
    data.user.currentStreak = 1;
    data.user.inRecoveryMode = false;
    data.user.recoveryUntil = '';
  } else if (diff === 1) {
    // Consecutive day
    if (data.user.inRecoveryMode) {
      // Recovery success — keep streak, just clear recovery
      data.user.inRecoveryMode = false;
      data.user.recoveryUntil = '';
    } else {
      data.user.currentStreak += 1;
    }
  } else if (diff === 2 && !data.user.inRecoveryMode) {
    // Missed 1 day — enter recovery mode, streak preserved
    data.user.inRecoveryMode = true;
    data.user.recoveryUntil = today;
  } else if (data.user.inRecoveryMode || diff > 2) {
    // Recovery failed or missed 2+ days — reset streak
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
  saveGuestData(data);
  return data.user;
}

// Habit operations
export function getGuestHabits(): GuestHabit[] {
  return getGuestData().habits;
}

export function createGuestHabit(habit: Omit<GuestHabit, 'id'>): GuestHabit {
  const data = getGuestData();
  const newHabit: GuestHabit = {
    id: `habit_${Date.now()}`,
    ...habit,
  };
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

// Completion operations
export function getGuestCompletions(date: string): GuestCompletion[] {
  const data = getGuestData();
  return data.completions.filter(c => c.completedDate === date);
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
  const newCompletion: GuestCompletion = {
    id: `completion_${Date.now()}`,
    ...completion,
  };
  data.completions.push(newCompletion);

  data.user.totalXP += completion.xpEarned;
  data.user.currentLevel = Math.floor(data.user.totalXP / 1000) + 1;

  saveGuestData(data);
  return newCompletion;
}

export function deleteGuestCompletion(habitId: string, date: string) {
  const data = getGuestData();
  const completion = data.completions.find(c => c.habitId === habitId && c.completedDate === date);
  if (completion) {
    data.user.totalXP = Math.max(0, data.user.totalXP - completion.xpEarned);
    data.user.currentLevel = Math.floor(data.user.totalXP / 1000) + 1;
  }
  data.completions = data.completions.filter(c => !(c.habitId === habitId && c.completedDate === date));
  saveGuestData(data);
}

// Mood operations
export function getGuestMood(date: string): GuestMood | undefined {
  const data = getGuestData();
  return data.moods.find(m => m.moodDate === date);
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

  const newMood: GuestMood = {
    id: `mood_${Date.now()}`,
    ...mood,
  };
  data.moods.push(newMood);

  data.user.totalXP += mood.emotionalXP;
  data.user.currentLevel = Math.floor(data.user.totalXP / 1000) + 1;

  saveGuestData(data);
  return newMood;
}

// Reflection operations
export function getGuestReflection(date: string): GuestReflection | undefined {
  const data = getGuestData();
  return data.reflections.find(r => r.reflectionDate === date);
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

  const newReflection: GuestReflection = {
    id: `reflection_${Date.now()}`,
    ...reflection,
  };
  data.reflections.push(newReflection);

  saveGuestData(data);
  return newReflection;
}

export function exportGuestData(): GuestData {
  return getGuestData();
}

export function clearGuestData() {
  localStorage.removeItem(GUEST_STORAGE_KEY);
}
