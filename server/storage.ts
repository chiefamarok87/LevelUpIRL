// Reference: blueprint:javascript_log_in_with_replit
import {
  users,
  habits,
  dailyCompletions,
  moods,
  reflections,
  type User,
  type UpsertUser,
  type Habit,
  type InsertHabit,
  type DailyCompletion,
  type InsertDailyCompletion,
  type Mood,
  type InsertMood,
  type Reflection,
  type InsertReflection,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, gte } from "drizzle-orm";

// Interface for storage operations
export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserProgress(userId: string, xpChange: number, levelChange?: number): Promise<User>;
  updateUserStreak(userId: string, streak: number, lastActiveDate: string): Promise<User>;

  // Habit operations
  createHabit(habit: InsertHabit): Promise<Habit>;
  getUserHabits(userId: string): Promise<Habit[]>;
  deleteHabit(habitId: string): Promise<void>;

  // Daily completion operations
  createCompletion(completion: InsertDailyCompletion): Promise<DailyCompletion>;
  getCompletionsForDate(userId: string, date: string): Promise<DailyCompletion[]>;
  deleteCompletion(userId: string, habitId: string, date: string): Promise<void>;

  // Mood operations
  createMood(mood: InsertMood): Promise<Mood>;
  getMoodForDate(userId: string, date: string): Promise<Mood | undefined>;
  getRecentMoods(userId: string, days: number): Promise<Mood[]>;
  updateMood(moodId: string, moodData: Partial<InsertMood>): Promise<Mood>;

  // Reflection operations
  createReflection(reflection: InsertReflection): Promise<Reflection>;
  getReflectionForDate(userId: string, date: string): Promise<Reflection | undefined>;
  getRecentReflections(userId: string, limit: number): Promise<Reflection[]>;
  updateReflection(reflectionId: string, content: string): Promise<Reflection>;
}

export class DatabaseStorage implements IStorage {
  // User operations (required for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUserProgress(userId: string, xpChange: number, levelChange: number = 0): Promise<User> {
    const [user] = await db
      .update(users)
      .set({
        totalXP: xpChange,
        currentLevel: levelChange,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async updateUserStreak(userId: string, streak: number, lastActiveDate: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({
        currentStreak: streak,
        lastActiveDate,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  // Habit operations
  async createHabit(habit: InsertHabit): Promise<Habit> {
    const [newHabit] = await db.insert(habits).values(habit).returning();
    return newHabit;
  }

  async getUserHabits(userId: string): Promise<Habit[]> {
    return await db.select().from(habits).where(eq(habits.userId, userId));
  }

  async deleteHabit(habitId: string): Promise<void> {
    await db.delete(habits).where(eq(habits.id, habitId));
  }

  // Daily completion operations
  async createCompletion(completion: InsertDailyCompletion): Promise<DailyCompletion> {
    const [newCompletion] = await db.insert(dailyCompletions).values(completion).returning();
    return newCompletion;
  }

  async getCompletionsForDate(userId: string, date: string): Promise<DailyCompletion[]> {
    return await db
      .select()
      .from(dailyCompletions)
      .where(
        and(
          eq(dailyCompletions.userId, userId),
          eq(dailyCompletions.completedDate, date)
        )
      );
  }

  async deleteCompletion(userId: string, habitId: string, date: string): Promise<void> {
    await db
      .delete(dailyCompletions)
      .where(
        and(
          eq(dailyCompletions.userId, userId),
          eq(dailyCompletions.habitId, habitId),
          eq(dailyCompletions.completedDate, date)
        )
      );
  }

  // Mood operations
  async createMood(mood: InsertMood): Promise<Mood> {
    const [newMood] = await db.insert(moods).values(mood).returning();
    return newMood;
  }

  async getMoodForDate(userId: string, date: string): Promise<Mood | undefined> {
    const [mood] = await db
      .select()
      .from(moods)
      .where(and(eq(moods.userId, userId), eq(moods.moodDate, date)));
    return mood;
  }

  async getRecentMoods(userId: string, days: number): Promise<Mood[]> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    const cutoffDateStr = cutoffDate.toISOString().split('T')[0];

    return await db
      .select()
      .from(moods)
      .where(and(eq(moods.userId, userId), gte(moods.moodDate, cutoffDateStr)))
      .orderBy(desc(moods.moodDate));
  }

  async updateMood(moodId: string, moodData: Partial<InsertMood>): Promise<Mood> {
    const [updatedMood] = await db
      .update(moods)
      .set(moodData)
      .where(eq(moods.id, moodId))
      .returning();
    return updatedMood;
  }

  // Reflection operations
  async createReflection(reflection: InsertReflection): Promise<Reflection> {
    const [newReflection] = await db.insert(reflections).values(reflection).returning();
    return newReflection;
  }

  async getReflectionForDate(userId: string, date: string): Promise<Reflection | undefined> {
    const [reflection] = await db
      .select()
      .from(reflections)
      .where(
        and(
          eq(reflections.userId, userId),
          eq(reflections.reflectionDate, date)
        )
      );
    return reflection;
  }

  async getRecentReflections(userId: string, limit: number): Promise<Reflection[]> {
    return await db
      .select()
      .from(reflections)
      .where(eq(reflections.userId, userId))
      .orderBy(desc(reflections.reflectionDate))
      .limit(limit);
  }

  async updateReflection(reflectionId: string, content: string): Promise<Reflection> {
    const [updatedReflection] = await db
      .update(reflections)
      .set({ content })
      .where(eq(reflections.id, reflectionId))
      .returning();
    return updatedReflection;
  }
}

export const storage = new DatabaseStorage();
