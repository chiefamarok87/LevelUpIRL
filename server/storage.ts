import {
  users, habits, dailyCompletions, moods, reflections,
  friendships, groups, groupMembers, messages,
  type User, type UpsertUser, type Habit, type InsertHabit,
  type DailyCompletion, type InsertDailyCompletion,
  type Mood, type InsertMood, type Reflection, type InsertReflection,
  type Friendship, type Group, type InsertGroup, type GroupMember, type Message,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, gte, desc, or, ilike, ne } from "drizzle-orm";

export interface IStorage {
  // User
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserProgress(userId: string, totalXP: number, level: number): Promise<User>;
  updateUserStreak(userId: string, streak: number, lastActiveDate: string): Promise<User>;
  setRecoveryMode(userId: string, streak: number, recoveryUntil: string): Promise<User>;
  clearRecoveryMode(userId: string): Promise<User>;
  awardBonusXP(userId: string, xp: number): Promise<User>;
  // Habits
  createHabit(habit: InsertHabit): Promise<Habit>;
  getUserHabits(userId: string): Promise<Habit[]>;
  deleteHabit(habitId: string): Promise<void>;
  // Completions
  createCompletion(completion: InsertDailyCompletion): Promise<DailyCompletion>;
  getCompletionsForDate(userId: string, date: string): Promise<DailyCompletion[]>;
  getCompletionHistory(userId: string, days: number): Promise<DailyCompletion[]>;
  deleteCompletion(userId: string, habitId: string, date: string): Promise<void>;
  // Moods
  createMood(mood: InsertMood): Promise<Mood>;
  getMoodForDate(userId: string, date: string): Promise<Mood | undefined>;
  getRecentMoods(userId: string, days: number): Promise<Mood[]>;
  updateMood(moodId: string, moodData: Partial<InsertMood>): Promise<Mood>;
  // Reflections
  createReflection(reflection: InsertReflection): Promise<Reflection>;
  getReflectionForDate(userId: string, date: string): Promise<Reflection | undefined>;
  getRecentReflections(userId: string, limit: number): Promise<Reflection[]>;
  updateReflection(reflectionId: string, content: string): Promise<Reflection>;
  // Social - Friends
  searchUsers(query: string, currentUserId: string): Promise<User[]>;
  sendFriendRequest(senderId: string, receiverId: string): Promise<Friendship>;
  getFriendships(userId: string): Promise<(Friendship & { otherUser: User | undefined })[]>;
  respondToFriendRequest(friendshipId: string, status: 'accepted' | 'declined'): Promise<Friendship>;
  getFriendsLeaderboard(userId: string): Promise<User[]>;
  // Social - Groups
  getPublicGroups(): Promise<(Group & { memberCount: number })[]>;
  getUserGroups(userId: string): Promise<(Group & { memberCount: number })[]>;
  createGroup(group: InsertGroup): Promise<Group>;
  joinGroup(groupId: string, userId: string): Promise<GroupMember>;
  leaveGroup(groupId: string, userId: string): Promise<void>;
  isGroupMember(groupId: string, userId: string): Promise<boolean>;
  // Social - Messages
  getDMMessages(userId1: string, userId2: string): Promise<(Message & { senderName: string })[]>;
  sendDMMessage(senderId: string, recipientId: string, content: string): Promise<Message>;
  getGroupMessages(groupId: string): Promise<(Message & { senderName: string })[]>;
  sendGroupMessage(senderId: string, groupId: string, content: string): Promise<Message>;
}

export class DatabaseStorage implements IStorage {
  // ── User ──────────────────────────────────────────────────────────────
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db.insert(users).values(userData)
      .onConflictDoUpdate({ target: users.id, set: { ...userData, updatedAt: new Date() } })
      .returning();
    return user;
  }

  async updateUserProgress(userId: string, totalXP: number, level: number): Promise<User> {
    const [user] = await db.update(users)
      .set({ totalXP, currentLevel: level, updatedAt: new Date() })
      .where(eq(users.id, userId)).returning();
    return user;
  }

  async updateUserStreak(userId: string, streak: number, lastActiveDate: string): Promise<User> {
    const [user] = await db.update(users)
      .set({ currentStreak: streak, lastActiveDate, updatedAt: new Date() })
      .where(eq(users.id, userId)).returning();
    return user;
  }

  async setRecoveryMode(userId: string, streak: number, recoveryUntil: string): Promise<User> {
    const [user] = await db.update(users)
      .set({ inRecoveryMode: true, recoveryUntil, currentStreak: streak, lastActiveDate: recoveryUntil, updatedAt: new Date() })
      .where(eq(users.id, userId)).returning();
    return user;
  }

  async clearRecoveryMode(userId: string): Promise<User> {
    const [user] = await db.update(users)
      .set({ inRecoveryMode: false, recoveryUntil: null, updatedAt: new Date() })
      .where(eq(users.id, userId)).returning();
    return user;
  }

  async awardBonusXP(userId: string, xp: number): Promise<User> {
    const current = await this.getUser(userId);
    if (!current) throw new Error("User not found");
    const newTotalXP = current.totalXP + xp;
    const newLevel = Math.floor(newTotalXP / 1000) + 1;
    return this.updateUserProgress(userId, newTotalXP, newLevel);
  }

  // ── Habits ────────────────────────────────────────────────────────────
  async createHabit(habit: InsertHabit): Promise<Habit> {
    const [h] = await db.insert(habits).values(habit).returning();
    return h;
  }

  async getUserHabits(userId: string): Promise<Habit[]> {
    return db.select().from(habits).where(eq(habits.userId, userId));
  }

  async deleteHabit(habitId: string): Promise<void> {
    await db.delete(habits).where(eq(habits.id, habitId));
  }

  // ── Completions ───────────────────────────────────────────────────────
  async createCompletion(completion: InsertDailyCompletion): Promise<DailyCompletion> {
    const [c] = await db.insert(dailyCompletions).values(completion).returning();
    return c;
  }

  async getCompletionsForDate(userId: string, date: string): Promise<DailyCompletion[]> {
    return db.select().from(dailyCompletions)
      .where(and(eq(dailyCompletions.userId, userId), eq(dailyCompletions.completedDate, date)));
  }

  async getCompletionHistory(userId: string, days: number): Promise<DailyCompletion[]> {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    const cutoffStr = cutoff.toISOString().split('T')[0];
    return db.select().from(dailyCompletions)
      .where(and(eq(dailyCompletions.userId, userId), gte(dailyCompletions.completedDate, cutoffStr)))
      .orderBy(desc(dailyCompletions.completedDate));
  }

  async deleteCompletion(userId: string, habitId: string, date: string): Promise<void> {
    await db.delete(dailyCompletions)
      .where(and(eq(dailyCompletions.userId, userId), eq(dailyCompletions.habitId, habitId), eq(dailyCompletions.completedDate, date)));
  }

  // ── Moods ─────────────────────────────────────────────────────────────
  async createMood(mood: InsertMood): Promise<Mood> {
    const [m] = await db.insert(moods).values(mood).returning();
    return m;
  }

  async getMoodForDate(userId: string, date: string): Promise<Mood | undefined> {
    const [m] = await db.select().from(moods)
      .where(and(eq(moods.userId, userId), eq(moods.moodDate, date)));
    return m;
  }

  async getRecentMoods(userId: string, days: number): Promise<Mood[]> {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    const cutoffStr = cutoff.toISOString().split('T')[0];
    return db.select().from(moods)
      .where(and(eq(moods.userId, userId), gte(moods.moodDate, cutoffStr)))
      .orderBy(desc(moods.moodDate));
  }

  async updateMood(moodId: string, moodData: Partial<InsertMood>): Promise<Mood> {
    const [m] = await db.update(moods).set(moodData).where(eq(moods.id, moodId)).returning();
    return m;
  }

  // ── Reflections ───────────────────────────────────────────────────────
  async createReflection(reflection: InsertReflection): Promise<Reflection> {
    const [r] = await db.insert(reflections).values(reflection).returning();
    return r;
  }

  async getReflectionForDate(userId: string, date: string): Promise<Reflection | undefined> {
    const [r] = await db.select().from(reflections)
      .where(and(eq(reflections.userId, userId), eq(reflections.reflectionDate, date)));
    return r;
  }

  async getRecentReflections(userId: string, limit: number): Promise<Reflection[]> {
    return db.select().from(reflections)
      .where(eq(reflections.userId, userId))
      .orderBy(desc(reflections.reflectionDate)).limit(limit);
  }

  async updateReflection(reflectionId: string, content: string): Promise<Reflection> {
    const [r] = await db.update(reflections).set({ content }).where(eq(reflections.id, reflectionId)).returning();
    return r;
  }

  // ── Social – Friends ──────────────────────────────────────────────────
  async searchUsers(query: string, currentUserId: string): Promise<User[]> {
    return db.select().from(users)
      .where(and(
        ne(users.id, currentUserId),
        or(
          ilike(users.firstName, `%${query}%`),
          ilike(users.lastName, `%${query}%`),
          ilike(users.email, `%${query}%`),
        )
      ))
      .limit(10);
  }

  async sendFriendRequest(senderId: string, receiverId: string): Promise<Friendship> {
    const [f] = await db.insert(friendships).values({ senderId, receiverId, status: 'pending' }).returning();
    return f;
  }

  async getFriendships(userId: string): Promise<(Friendship & { otherUser: User | undefined })[]> {
    const rows = await db.select().from(friendships)
      .where(or(eq(friendships.senderId, userId), eq(friendships.receiverId, userId)));
    const result = await Promise.all(rows.map(async (f) => {
      const otherId = f.senderId === userId ? f.receiverId : f.senderId;
      const otherUser = await this.getUser(otherId);
      return { ...f, otherUser };
    }));
    return result;
  }

  async respondToFriendRequest(friendshipId: string, status: 'accepted' | 'declined'): Promise<Friendship> {
    const [f] = await db.update(friendships).set({ status }).where(eq(friendships.id, friendshipId)).returning();
    return f;
  }

  async getFriendsLeaderboard(userId: string): Promise<User[]> {
    const friendships_data = await db.select().from(friendships)
      .where(and(
        or(eq(friendships.senderId, userId), eq(friendships.receiverId, userId)),
        eq(friendships.status, 'accepted')
      ));
    const friendIds = friendships_data.map(f => f.senderId === userId ? f.receiverId : f.senderId);
    const allIds = [userId, ...friendIds];
    const allUsers = await Promise.all(allIds.map(id => this.getUser(id)));
    return allUsers.filter(Boolean).sort((a, b) => (b!.totalXP - a!.totalXP)) as User[];
  }

  // ── Social – Groups ───────────────────────────────────────────────────
  async getPublicGroups(): Promise<(Group & { memberCount: number })[]> {
    const allGroups = await db.select().from(groups).orderBy(desc(groups.createdAt));
    return Promise.all(allGroups.map(async (g) => {
      const members = await db.select().from(groupMembers).where(eq(groupMembers.groupId, g.id));
      return { ...g, memberCount: members.length };
    }));
  }

  async getUserGroups(userId: string): Promise<(Group & { memberCount: number })[]> {
    const memberships = await db.select().from(groupMembers).where(eq(groupMembers.userId, userId));
    return Promise.all(memberships.map(async (m) => {
      const [g] = await db.select().from(groups).where(eq(groups.id, m.groupId));
      const members = await db.select().from(groupMembers).where(eq(groupMembers.groupId, m.groupId));
      return { ...g, memberCount: members.length };
    }));
  }

  async createGroup(group: InsertGroup): Promise<Group> {
    const [g] = await db.insert(groups).values(group).returning();
    // Creator auto-joins
    await db.insert(groupMembers).values({ groupId: g.id, userId: group.createdBy });
    return g;
  }

  async joinGroup(groupId: string, userId: string): Promise<GroupMember> {
    const [m] = await db.insert(groupMembers).values({ groupId, userId }).returning();
    return m;
  }

  async leaveGroup(groupId: string, userId: string): Promise<void> {
    await db.delete(groupMembers).where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, userId)));
  }

  async isGroupMember(groupId: string, userId: string): Promise<boolean> {
    const [m] = await db.select().from(groupMembers)
      .where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, userId)));
    return !!m;
  }

  // ── Social – Messages ─────────────────────────────────────────────────
  async getDMMessages(userId1: string, userId2: string): Promise<(Message & { senderName: string })[]> {
    const rows = await db.select().from(messages)
      .where(
        or(
          and(eq(messages.senderId, userId1), eq(messages.recipientId, userId2)),
          and(eq(messages.senderId, userId2), eq(messages.recipientId, userId1)),
        )
      )
      .orderBy(messages.createdAt)
      .limit(100);
    return Promise.all(rows.map(async (m) => {
      const sender = await this.getUser(m.senderId);
      return { ...m, senderName: sender?.firstName || 'User' };
    }));
  }

  async sendDMMessage(senderId: string, recipientId: string, content: string): Promise<Message> {
    const [m] = await db.insert(messages).values({ senderId, recipientId, content }).returning();
    return m;
  }

  async getGroupMessages(groupId: string): Promise<(Message & { senderName: string })[]> {
    const rows = await db.select().from(messages)
      .where(eq(messages.groupId, groupId))
      .orderBy(messages.createdAt)
      .limit(100);
    return Promise.all(rows.map(async (m) => {
      const sender = await this.getUser(m.senderId);
      return { ...m, senderName: sender?.firstName || 'User' };
    }));
  }

  async sendGroupMessage(senderId: string, groupId: string, content: string): Promise<Message> {
    const [m] = await db.insert(messages).values({ senderId, groupId, content }).returning();
    return m;
  }
}

export const storage = new DatabaseStorage();
