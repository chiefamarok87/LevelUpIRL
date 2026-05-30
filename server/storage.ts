import {
  users, habits, dailyCompletions, moods, reflections,
  friendships, groups, groupMembers, messages, avatarEmotes,
  avatarConfig, shopItems, userItems, playerSpace, spaceLikes,
  type User, type UpsertUser, type Habit, type InsertHabit,
  type DailyCompletion, type InsertDailyCompletion,
  type Mood, type InsertMood, type Reflection, type InsertReflection,
  type Friendship, type Group, type InsertGroup, type GroupMember, type Message,
  type AvatarConfig, type InsertAvatarConfig, type ShopItem, type UserItem,
  type PlayerSpace, type InsertPlayerSpace, type AvatarEmote,
} from "@shared/schema";
import { COSMETICS } from "@shared/avatarCatalog";
import { db } from "./db";
import { eq, and, gte, lt, desc, or, ilike, ne, sql, inArray } from "drizzle-orm";

export type RecentEmote = AvatarEmote & { senderName: string };

// Only emotes from the last 30s are surfaced as live reactions in the play space.
export const EMOTE_WINDOW_MS = 30_000;

// A sender can only repeat the same emote at the same recipient once per this
// window, to keep a single friend from being flooded with identical reactions.
export const EMOTE_COOLDOWN_MS = 3_000;

// Emotes are only ever read for a short period (live reactions + catching up on
// missed reactions), so anything older than this retention window is purged to
// keep the table from growing unbounded. Kept generously larger than the live
// window so a player returning after a few days still sees what they missed.
export const EMOTE_RETENTION_MS = 3 * 24 * 60 * 60 * 1000; // 3 days

// ── Shop items seed data (derived from the shared catalog) ─────────────────────
export const SHOP_ITEMS: ShopItem[] = COSMETICS;

export interface IStorage {
  // User
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserProgress(userId: string, totalXP: number, level: number): Promise<User>;
  updateUserStreak(userId: string, streak: number, lastActiveDate: string): Promise<User>;
  setRecoveryMode(userId: string, streak: number, recoveryUntil: string): Promise<User>;
  clearRecoveryMode(userId: string): Promise<User>;
  awardBonusXP(userId: string, xp: number): Promise<User>;
  awardGold(userId: string, gold: number): Promise<User>;
  spendGold(userId: string, gold: number): Promise<User>;
  setReduceMotion(userId: string, reduceMotion: boolean): Promise<User>;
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
  // Social
  searchUsers(query: string, currentUserId: string): Promise<User[]>;
  sendFriendRequest(senderId: string, receiverId: string): Promise<Friendship>;
  getFriendships(userId: string): Promise<(Friendship & { otherUser: User | undefined })[]>;
  respondToFriendRequest(friendshipId: string, status: 'accepted' | 'declined'): Promise<Friendship>;
  getFriendsLeaderboard(userId: string): Promise<User[]>;
  getPublicGroups(): Promise<(Group & { memberCount: number })[]>;
  getUserGroups(userId: string): Promise<(Group & { memberCount: number })[]>;
  createGroup(group: InsertGroup): Promise<Group>;
  joinGroup(groupId: string, userId: string): Promise<GroupMember>;
  leaveGroup(groupId: string, userId: string): Promise<void>;
  isGroupMember(groupId: string, userId: string): Promise<boolean>;
  getDMMessages(userId1: string, userId2: string): Promise<(Message & { senderName: string })[]>;
  sendDMMessage(senderId: string, recipientId: string, content: string): Promise<Message>;
  getGroupMessages(groupId: string): Promise<(Message & { senderName: string })[]>;
  sendGroupMessage(senderId: string, groupId: string, content: string): Promise<Message>;
  sendEmote(senderId: string, recipientId: string, emote: string): Promise<AvatarEmote>;
  isEmoteOnCooldown(senderId: string, recipientId: string, emote: string): Promise<boolean>;
  getRecentEmotes(userId: string): Promise<RecentEmote[]>;
  getMissedEmotes(userId: string): Promise<RecentEmote[]>;
  getEmoteHistory(userId: string, limit: number, before?: Date): Promise<RecentEmote[]>;
  markEmotesSeen(userId: string): Promise<void>;
  purgeOldEmotes(): Promise<number>;
  // Avatar
  getAvatarConfig(userId: string): Promise<AvatarConfig | undefined>;
  upsertAvatarConfig(userId: string, config: Partial<InsertAvatarConfig>): Promise<AvatarConfig>;
  getShopItems(): Promise<ShopItem[]>;
  seedShopItems(): Promise<void>;
  getUserItems(userId: string): Promise<UserItem[]>;
  purchaseItem(userId: string, itemId: string): Promise<UserItem>;
  // Player Space
  getPlayerSpace(userId: string): Promise<PlayerSpace | undefined>;
  upsertPlayerSpace(userId: string, config: Partial<InsertPlayerSpace>): Promise<PlayerSpace>;
  likeSpace(ownerId: string, likerId: string): Promise<{ likes: number; alreadyLiked: boolean }>;
}

export class DatabaseStorage implements IStorage {
  // ── User ──────────────────────────────────────────────────────────────
  async getUser(id: string): Promise<User | undefined> {
    const [u] = await db.select().from(users).where(eq(users.id, id));
    return u;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [u] = await db.insert(users).values(userData)
      .onConflictDoUpdate({ target: users.id, set: { ...userData, updatedAt: new Date() } })
      .returning();
    return u;
  }

  async updateUserProgress(userId: string, totalXP: number, level: number): Promise<User> {
    const [u] = await db.update(users).set({ totalXP, currentLevel: level, updatedAt: new Date() }).where(eq(users.id, userId)).returning();
    return u;
  }

  async updateUserStreak(userId: string, streak: number, lastActiveDate: string): Promise<User> {
    const [u] = await db.update(users).set({ currentStreak: streak, lastActiveDate, updatedAt: new Date() }).where(eq(users.id, userId)).returning();
    return u;
  }

  async setRecoveryMode(userId: string, streak: number, recoveryUntil: string): Promise<User> {
    const [u] = await db.update(users).set({ inRecoveryMode: true, recoveryUntil, currentStreak: streak, lastActiveDate: recoveryUntil, updatedAt: new Date() }).where(eq(users.id, userId)).returning();
    return u;
  }

  async clearRecoveryMode(userId: string): Promise<User> {
    const [u] = await db.update(users).set({ inRecoveryMode: false, recoveryUntil: null, updatedAt: new Date() }).where(eq(users.id, userId)).returning();
    return u;
  }

  async awardBonusXP(userId: string, xp: number): Promise<User> {
    const current = await this.getUser(userId);
    if (!current) throw new Error("User not found");
    const newXP = current.totalXP + xp;
    return this.updateUserProgress(userId, newXP, Math.floor(newXP / 1000) + 1);
  }

  async awardGold(userId: string, gold: number): Promise<User> {
    const current = await this.getUser(userId);
    if (!current) throw new Error("User not found");
    const [u] = await db.update(users).set({ gold: current.gold + gold, updatedAt: new Date() }).where(eq(users.id, userId)).returning();
    return u;
  }

  async spendGold(userId: string, gold: number): Promise<User> {
    const current = await this.getUser(userId);
    if (!current) throw new Error("User not found");
    if (current.gold < gold) throw new Error("Not enough gold");
    const [u] = await db.update(users).set({ gold: current.gold - gold, updatedAt: new Date() }).where(eq(users.id, userId)).returning();
    return u;
  }

  async setReduceMotion(userId: string, reduceMotion: boolean): Promise<User> {
    const [u] = await db.update(users).set({ reduceMotion, updatedAt: new Date() }).where(eq(users.id, userId)).returning();
    return u;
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
    return db.select().from(dailyCompletions).where(and(eq(dailyCompletions.userId, userId), eq(dailyCompletions.completedDate, date)));
  }

  async getCompletionHistory(userId: string, days: number): Promise<DailyCompletion[]> {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    const cutoffStr = cutoff.toISOString().split('T')[0];
    return db.select().from(dailyCompletions).where(and(eq(dailyCompletions.userId, userId), gte(dailyCompletions.completedDate, cutoffStr))).orderBy(desc(dailyCompletions.completedDate));
  }

  async deleteCompletion(userId: string, habitId: string, date: string): Promise<void> {
    await db.delete(dailyCompletions).where(and(eq(dailyCompletions.userId, userId), eq(dailyCompletions.habitId, habitId), eq(dailyCompletions.completedDate, date)));
  }

  // ── Moods ─────────────────────────────────────────────────────────────
  async createMood(mood: InsertMood): Promise<Mood> {
    const [m] = await db.insert(moods).values(mood).returning();
    return m;
  }

  async getMoodForDate(userId: string, date: string): Promise<Mood | undefined> {
    const [m] = await db.select().from(moods).where(and(eq(moods.userId, userId), eq(moods.moodDate, date)));
    return m;
  }

  async getRecentMoods(userId: string, days: number): Promise<Mood[]> {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    return db.select().from(moods).where(and(eq(moods.userId, userId), gte(moods.moodDate, cutoff.toISOString().split('T')[0]))).orderBy(desc(moods.moodDate));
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
    const [r] = await db.select().from(reflections).where(and(eq(reflections.userId, userId), eq(reflections.reflectionDate, date)));
    return r;
  }

  async getRecentReflections(userId: string, limit: number): Promise<Reflection[]> {
    return db.select().from(reflections).where(eq(reflections.userId, userId)).orderBy(desc(reflections.reflectionDate)).limit(limit);
  }

  async updateReflection(reflectionId: string, content: string): Promise<Reflection> {
    const [r] = await db.update(reflections).set({ content }).where(eq(reflections.id, reflectionId)).returning();
    return r;
  }

  // ── Social ────────────────────────────────────────────────────────────
  async searchUsers(query: string, currentUserId: string): Promise<User[]> {
    return db.select().from(users).where(and(ne(users.id, currentUserId), or(ilike(users.firstName, `%${query}%`), ilike(users.lastName, `%${query}%`), ilike(users.email, `%${query}%`)))).limit(10);
  }

  async sendFriendRequest(senderId: string, receiverId: string): Promise<Friendship> {
    const [f] = await db.insert(friendships).values({ senderId, receiverId, status: 'pending' }).returning();
    return f;
  }

  async getFriendships(userId: string): Promise<(Friendship & { otherUser: User | undefined })[]> {
    const rows = await db.select().from(friendships).where(or(eq(friendships.senderId, userId), eq(friendships.receiverId, userId)));
    return Promise.all(rows.map(async f => {
      const otherId = f.senderId === userId ? f.receiverId : f.senderId;
      return { ...f, otherUser: await this.getUser(otherId) };
    }));
  }

  async respondToFriendRequest(friendshipId: string, status: 'accepted' | 'declined'): Promise<Friendship> {
    const [f] = await db.update(friendships).set({ status }).where(eq(friendships.id, friendshipId)).returning();
    return f;
  }

  async getFriendsLeaderboard(userId: string): Promise<User[]> {
    const fs = await db.select().from(friendships).where(and(or(eq(friendships.senderId, userId), eq(friendships.receiverId, userId)), eq(friendships.status, 'accepted')));
    const friendIds = fs.map(f => f.senderId === userId ? f.receiverId : f.senderId);
    const allUsers = await Promise.all([userId, ...friendIds].map(id => this.getUser(id)));
    return allUsers.filter(Boolean).sort((a, b) => (b!.totalXP - a!.totalXP)) as User[];
  }

  async getPublicGroups(): Promise<(Group & { memberCount: number })[]> {
    const all = await db.select().from(groups).orderBy(desc(groups.createdAt));
    return Promise.all(all.map(async g => ({ ...g, memberCount: (await db.select().from(groupMembers).where(eq(groupMembers.groupId, g.id))).length })));
  }

  async getUserGroups(userId: string): Promise<(Group & { memberCount: number })[]> {
    const memberships = await db.select().from(groupMembers).where(eq(groupMembers.userId, userId));
    return Promise.all(memberships.map(async m => {
      const [g] = await db.select().from(groups).where(eq(groups.id, m.groupId));
      const count = (await db.select().from(groupMembers).where(eq(groupMembers.groupId, m.groupId))).length;
      return { ...g, memberCount: count };
    }));
  }

  async createGroup(group: InsertGroup): Promise<Group> {
    const [g] = await db.insert(groups).values(group).returning();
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
    const [m] = await db.select().from(groupMembers).where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, userId)));
    return !!m;
  }

  async getDMMessages(userId1: string, userId2: string): Promise<(Message & { senderName: string })[]> {
    const rows = await db.select().from(messages).where(or(and(eq(messages.senderId, userId1), eq(messages.recipientId, userId2)), and(eq(messages.senderId, userId2), eq(messages.recipientId, userId1)))).orderBy(messages.createdAt).limit(100);
    return Promise.all(rows.map(async m => ({ ...m, senderName: (await this.getUser(m.senderId))?.firstName || 'User' })));
  }

  async sendDMMessage(senderId: string, recipientId: string, content: string): Promise<Message> {
    const [m] = await db.insert(messages).values({ senderId, recipientId, content }).returning();
    return m;
  }

  async getGroupMessages(groupId: string): Promise<(Message & { senderName: string })[]> {
    const rows = await db.select().from(messages).where(eq(messages.groupId, groupId)).orderBy(messages.createdAt).limit(100);
    return Promise.all(rows.map(async m => ({ ...m, senderName: (await this.getUser(m.senderId))?.firstName || 'User' })));
  }

  async sendGroupMessage(senderId: string, groupId: string, content: string): Promise<Message> {
    const [m] = await db.insert(messages).values({ senderId, groupId, content }).returning();
    return m;
  }

  async sendEmote(senderId: string, recipientId: string, emote: string): Promise<AvatarEmote> {
    const [e] = await db.insert(avatarEmotes).values({ senderId, recipientId, emote }).returning();
    return e;
  }

  async isEmoteOnCooldown(senderId: string, recipientId: string, emote: string): Promise<boolean> {
    const since = new Date(Date.now() - EMOTE_COOLDOWN_MS);
    const [recent] = await db.select({ id: avatarEmotes.id }).from(avatarEmotes).where(
      and(
        eq(avatarEmotes.senderId, senderId),
        eq(avatarEmotes.recipientId, recipientId),
        eq(avatarEmotes.emote, emote),
        gte(avatarEmotes.createdAt, since),
      ),
    ).limit(1);
    return !!recent;
  }

  async getRecentEmotes(userId: string): Promise<RecentEmote[]> {
    // The play space shows the current user plus their accepted friends, so the
    // relevant reactions are those targeted at anyone in that visible set.
    const fs = await db.select().from(friendships).where(
      and(or(eq(friendships.senderId, userId), eq(friendships.receiverId, userId)), eq(friendships.status, 'accepted')),
    );
    const friendIds = fs.map(f => (f.senderId === userId ? f.receiverId : f.senderId));
    const visibleIds = Array.from(new Set([userId, ...friendIds]));
    const since = new Date(Date.now() - EMOTE_WINDOW_MS);
    const rows = await db.select().from(avatarEmotes).where(
      and(gte(avatarEmotes.createdAt, since), inArray(avatarEmotes.recipientId, visibleIds)),
    ).orderBy(avatarEmotes.createdAt);
    return Promise.all(rows.map(async r => ({
      ...r,
      senderName: (await this.getUser(r.senderId))?.firstName || 'A friend',
    })));
  }

  async getMissedEmotes(userId: string): Promise<RecentEmote[]> {
    // Emotes the user received since they last viewed their reactions. Unlike
    // getRecentEmotes (a live 30s window over the whole visible crew), this is
    // scoped to emotes targeted directly at the user so they can catch up on
    // anything they missed while away.
    const user = await this.getUser(userId);
    const since = user?.emotesSeenAt ?? new Date(0);
    const rows = await db.select().from(avatarEmotes).where(
      and(eq(avatarEmotes.recipientId, userId), gte(avatarEmotes.createdAt, since)),
    ).orderBy(desc(avatarEmotes.createdAt));
    return Promise.all(rows.map(async r => ({
      ...r,
      senderName: (await this.getUser(r.senderId))?.firstName || 'A friend',
    })));
  }

  async getEmoteHistory(userId: string, limit: number, before?: Date): Promise<RecentEmote[]> {
    // A persistent history of reactions the user has received, regardless of
    // whether they've been "seen". Ordered newest-first and capped by `limit`,
    // with an optional `before` cursor (createdAt) for pagination.
    const conditions = [eq(avatarEmotes.recipientId, userId)];
    if (before) conditions.push(lt(avatarEmotes.createdAt, before));
    const rows = await db.select().from(avatarEmotes).where(and(...conditions))
      .orderBy(desc(avatarEmotes.createdAt)).limit(limit);
    return Promise.all(rows.map(async r => ({
      ...r,
      senderName: (await this.getUser(r.senderId))?.firstName || 'A friend',
    })));
  }

  async markEmotesSeen(userId: string): Promise<void> {
    await db.update(users).set({ emotesSeenAt: new Date() }).where(eq(users.id, userId));
  }

  async purgeOldEmotes(): Promise<number> {
    const cutoff = new Date(Date.now() - EMOTE_RETENTION_MS);
    const deleted = await db.delete(avatarEmotes)
      .where(lt(avatarEmotes.createdAt, cutoff)).returning({ id: avatarEmotes.id });
    return deleted.length;
  }

  // ── Avatar ────────────────────────────────────────────────────────────
  async seedShopItems(): Promise<void> {
    await db.insert(shopItems).values(SHOP_ITEMS).onConflictDoNothing();
  }

  async getShopItems(): Promise<ShopItem[]> {
    return db.select().from(shopItems);
  }

  async getAvatarConfig(userId: string): Promise<AvatarConfig | undefined> {
    const [cfg] = await db.select().from(avatarConfig).where(eq(avatarConfig.userId, userId));
    return cfg;
  }

  async upsertAvatarConfig(userId: string, config: Partial<InsertAvatarConfig>): Promise<AvatarConfig> {
    const existing = await this.getAvatarConfig(userId);
    if (existing) {
      const [updated] = await db.update(avatarConfig).set({ ...config, updatedAt: new Date() }).where(eq(avatarConfig.userId, userId)).returning();
      return updated;
    } else {
      const [created] = await db.insert(avatarConfig).values({ userId, ...config }).returning();
      return created;
    }
  }

  async getUserItems(userId: string): Promise<UserItem[]> {
    return db.select().from(userItems).where(eq(userItems.userId, userId));
  }

  async purchaseItem(userId: string, itemId: string): Promise<UserItem> {
    const item = SHOP_ITEMS.find(i => i.id === itemId);
    if (!item) throw new Error("Item not found");
    await this.spendGold(userId, item.goldCost);
    const [ui] = await db.insert(userItems).values({ userId, itemId }).returning();
    return ui;
  }

  // ── Player Space ──────────────────────────────────────────────────────
  async getPlayerSpace(userId: string): Promise<PlayerSpace | undefined> {
    const [ps] = await db.select().from(playerSpace).where(eq(playerSpace.userId, userId));
    return ps;
  }

  async upsertPlayerSpace(userId: string, config: Partial<typeof playerSpace.$inferInsert>): Promise<PlayerSpace> {
    const existing = await this.getPlayerSpace(userId);
    if (existing) {
      const [updated] = await db.update(playerSpace).set({ ...config, updatedAt: new Date() }).where(eq(playerSpace.userId, userId)).returning();
      return updated;
    }
    const [created] = await db.insert(playerSpace).values({ userId, ...config }).returning();
    return created;
  }

  async likeSpace(ownerId: string, likerId: string): Promise<{ likes: number; alreadyLiked: boolean }> {
    // Record the like; primary key (ownerId, likerId) prevents duplicates.
    const inserted = await db.insert(spaceLikes).values({ ownerId, likerId }).onConflictDoNothing().returning();
    const alreadyLiked = inserted.length === 0;
    if (!alreadyLiked) {
      // Atomic increment that also creates the space row if it doesn't exist yet.
      await db.insert(playerSpace).values({ userId: ownerId, likes: 1 }).onConflictDoUpdate({
        target: playerSpace.userId,
        set: { likes: sql`${playerSpace.likes} + 1` },
      });
    }
    const existing = await this.getPlayerSpace(ownerId);
    return { likes: existing?.likes ?? 0, alreadyLiked };
  }
}

export const storage = new DatabaseStorage();
