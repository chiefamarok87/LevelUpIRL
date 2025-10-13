// Guest mode using localStorage for unauthenticated users

interface GuestUser {
  totalXP: number;
  currentLevel: number;
  currentStreak: number;
  lastCheckDate: string;
  firstName: string;
}

interface GuestHabit {
  id: string;
  title: string;
  xpValue: number;
  icon: string;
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
    return JSON.parse(stored);
  }
  
  // Initialize with default guest user
  return {
    user: {
      totalXP: 0,
      currentLevel: 1,
      currentStreak: 0,
      lastCheckDate: '',
      firstName: 'Guest',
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

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split('T')[0];

  if (lastCheck === yesterdayStr) {
    // Continue streak
    data.user.currentStreak += 1;
  } else if (lastCheck !== today && lastCheck !== '') {
    // Reset streak
    data.user.currentStreak = 1;
  } else {
    // First time
    data.user.currentStreak = 1;
  }

  data.user.lastCheckDate = today;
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

export function createGuestCompletion(completion: Omit<GuestCompletion, 'id'>): GuestCompletion {
  const data = getGuestData();
  const newCompletion: GuestCompletion = {
    id: `completion_${Date.now()}`,
    ...completion,
  };
  data.completions.push(newCompletion);
  
  // Update user XP and level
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
  const moods: GuestMood[] = [];
  
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    const mood = data.moods.find(m => m.moodDate === dateStr);
    if (mood) {
      moods.push(mood);
    }
  }
  
  return moods;
}

export function saveGuestMood(mood: Omit<GuestMood, 'id'>): GuestMood {
  const data = getGuestData();
  
  // Remove existing mood for this date
  data.moods = data.moods.filter(m => m.moodDate !== mood.moodDate);
  
  const newMood: GuestMood = {
    id: `mood_${Date.now()}`,
    ...mood,
  };
  data.moods.push(newMood);
  
  // Add emotional XP to user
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
  const reflections: GuestReflection[] = [];
  
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    const reflection = data.reflections.find(r => r.reflectionDate === dateStr);
    if (reflection) {
      reflections.push(reflection);
    }
  }
  
  return reflections;
}

export function saveGuestReflection(reflection: Omit<GuestReflection, 'id'>): GuestReflection {
  const data = getGuestData();
  
  // Remove existing reflection for this date
  data.reflections = data.reflections.filter(r => r.reflectionDate !== reflection.reflectionDate);
  
  const newReflection: GuestReflection = {
    id: `reflection_${Date.now()}`,
    ...reflection,
  };
  data.reflections.push(newReflection);
  
  saveGuestData(data);
  return newReflection;
}

// Export all guest data (for migration to backend)
export function exportGuestData(): GuestData {
  return getGuestData();
}

// Clear guest data (after migration)
export function clearGuestData() {
  localStorage.removeItem(GUEST_STORAGE_KEY);
}
