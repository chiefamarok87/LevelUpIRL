import {
  users, habits, dailyCompletions, moods, reflections,
  friendships, groups, groupMembers, messages,
  avatarConfig, shopItems, userItems,
  type User, type UpsertUser, type Habit, type InsertHabit,
  type DailyCompletion, type InsertDailyCompletion,
  type Mood, type InsertMood, type Reflection, type InsertReflection,
  type Friendship, type Group, type InsertGroup, type GroupMember, type Message,
  type AvatarConfig, type InsertAvatarConfig, type ShopItem, type UserItem,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, gte, desc, or, ilike, ne } from "drizzle-orm";

// ── Shop items seed data ───────────────────────────────────────────────────────
export const SHOP_ITEMS: ShopItem[] = [
  // Helmets
  { id: "h-iron",     name: "Iron Helm",       description: "Basic protection for beginners",      category: "helmet",    goldCost: 15,  rarity: "common",    color: "#95A5A6" },
  { id: "h-steel",    name: "Steel Visor",      description: "Forged from tempered steel",          category: "helmet",    goldCost: 40,  rarity: "rare",      color: "#2980B9" },
  { id: "h-arcane",   name: "Arcane Hood",      description: "Enchanted for the disciplined mind",  category: "helmet",    goldCost: 120, rarity: "epic",      color: "#8E44AD" },
  { id: "h-crown",    name: "Champion Crown",   description: "Worn only by IRL Champions",          category: "helmet",    goldCost: 300, rarity: "legendary", color: "#F39C12" },
  // Armor
  { id: "a-vest",     name: "Training Vest",    description: "Light and flexible for daily grind",  category: "armor",     goldCost: 20,  rarity: "common",    color: "#7F8C8D" },
  { id: "a-knight",   name: "Knight Plate",     description: "Heavy battle-tested armor",           category: "armor",     goldCost: 50,  rarity: "rare",      color: "#34495E" },
  { id: "a-crystal",  name: "Crystal Armor",    description: "Shimmers with focus energy",          category: "armor",     goldCost: 150, rarity: "epic",      color: "#1ABC9C" },
  { id: "a-phoenix",  name: "Phoenix Armor",    description: "Flames that never burn out",          category: "armor",     goldCost: 400, rarity: "legendary", color: "#E74C3C" },
  // Weapons
  { id: "w-sword",    name: "Training Sword",   description: "Every warrior starts here",           category: "weapon",    goldCost: 10,  rarity: "common",    color: "#BDC3C7" },
  { id: "w-axe",      name: "War Axe",          description: "Heavy and powerful, for grinders",    category: "weapon",    goldCost: 60,  rarity: "rare",      color: "#E67E22" },
  { id: "w-staff",    name: "Mage Staff",       description: "Channel your inner discipline",       category: "weapon",    goldCost: 180, rarity: "epic",      color: "#9B59B6" },
  { id: "w-legend",   name: "Legendary Blade",  description: "A weapon of myth, earned not given",  category: "weapon",    goldCost: 500, rarity: "legendary", color: "#F1C40F" },
  // Capes
  { id: "c-cloak",    name: "Simple Cloak",     description: "Warmth for the long journey ahead",  category: "cape",      goldCost: 15,  rarity: "common",    color: "#7F8C8D" },
  { id: "c-hero",     name: "Hero Cape",         description: "It billows with purpose",            category: "cape",      goldCost: 45,  rarity: "rare",      color: "#E74C3C" },
  { id: "c-shadow",   name: "Shadow Cloak",      description: "From the realm of the dedicated",   category: "cape",      goldCost: 130, rarity: "epic",      color: "#2C3E50" },
  { id: "c-cosmic",   name: "Cosmic Cape",       description: "The stars follow you now",          category: "cape",      goldCost: 350, rarity: "legendary", color: "#3498DB" },
  // Accessories
  { id: "ac-band",    name: "Fitness Band",      description: "Track every rep, every day",        category: "accessory", goldCost: 10,  rarity: "common",    color: "#27AE60" },
  { id: "ac-charm",   name: "Lucky Charm",       description: "Fortune favors the consistent",     category: "accessory", goldCost: 35,  rarity: "rare",      color: "#2ECC71" },
  { id: "ac-dragon",  name: "Dragon Amulet",     description: "Ancient power for modern goals",    category: "accessory", goldCost: 100, rarity: "epic",      color: "#C0392B" },
  { id: "ac-ring",    name: "Champion Ring",     description: "Symbol of total mastery",           category: "accessory", goldCost: 250, rarity: "legendary", color: "#F39C12" },
  // Face accessories — Glasses
  { id: "fa-glasses-basic",  name: "Classic Specs",     description: "Simple wire frames, smart look",        category: "face", goldCost: 20,  rarity: "common",    color: "#95A5A6" },
  { id: "fa-glasses-blue",   name: "Blue Blockers",     description: "Block those rays, stay focused",        category: "face", goldCost: 50,  rarity: "rare",      color: "#2980B9" },
  { id: "fa-glasses-gold",   name: "Gold Frames",       description: "Pure luxury eye wear",                  category: "face", goldCost: 150, rarity: "epic",      color: "#F39C12" },
  // Face accessories — Shades
  { id: "fa-shades-black",   name: "Cool Shades",       description: "Look effortlessly cool",               category: "face", goldCost: 30,  rarity: "common",    color: "#2C3E50" },
  { id: "fa-shades-purple",  name: "Galaxy Vibes",      description: "Shades from another dimension",        category: "face", goldCost: 80,  rarity: "rare",      color: "#8E44AD" },
  { id: "fa-shades-gold",    name: "Champion Shades",   description: "Reserved for champions only",          category: "face", goldCost: 250, rarity: "legendary", color: "#D4A017" },
  // Face accessories — Earrings
  { id: "fa-ear-silver",     name: "Silver Studs",      description: "Clean and simple",                     category: "face", goldCost: 15,  rarity: "common",    color: "#BDC3C7" },
  { id: "fa-ear-gold",       name: "Gold Hoops",        description: "Classic gold hoops",                   category: "face", goldCost: 45,  rarity: "rare",      color: "#F39C12" },
  { id: "fa-ear-ruby",       name: "Ruby Drops",        description: "Rare gem earrings",                    category: "face", goldCost: 130, rarity: "epic",      color: "#E74C3C" },
  // Face accessories — Goggles
  { id: "fa-goggles-orange", name: "Gaming Goggles",    description: "Tinted for the serious grinder",       category: "face", goldCost: 70,  rarity: "rare",      color: "#E67E22" },
  { id: "fa-goggles-blue",   name: "Cyber Goggles",     description: "From a digital future",                category: "face", goldCost: 200, rarity: "epic",      color: "#2980B9" },
  // Shirts
  { id: "s-red",    name: "Warrior Red",    description: "Battle-ready fit",                 category: "shirt", goldCost: 20,  rarity: "common",    color: "#E74C3C" },
  { id: "s-blue",   name: "Ocean Blue",     description: "Cool and calm focus",              category: "shirt", goldCost: 20,  rarity: "common",    color: "#2980B9" },
  { id: "s-green",  name: "Forest Green",   description: "One with nature",                  category: "shirt", goldCost: 20,  rarity: "common",    color: "#27AE60" },
  { id: "s-purple", name: "Royal Purple",   description: "Born to lead",                     category: "shirt", goldCost: 45,  rarity: "rare",      color: "#8E44AD" },
  { id: "s-black",  name: "Shadow Black",   description: "Dark and disciplined",             category: "shirt", goldCost: 40,  rarity: "rare",      color: "#2C3E50" },
  { id: "s-orange", name: "Sunset Fire",    description: "Burn bright every day",            category: "shirt", goldCost: 35,  rarity: "rare",      color: "#E67E22" },
  { id: "s-teal",   name: "Champion Teal",  description: "Elite status drip",               category: "shirt", goldCost: 120, rarity: "epic",      color: "#1ABC9C" },
  { id: "s-legend", name: "Legendary Fit",  description: "IRL Champions only",              category: "shirt", goldCost: 300, rarity: "legendary", color: "#F1C40F" },
  // Pants
  { id: "p-black",  name: "Black Slacks",   description: "Always classic",                   category: "pants", goldCost: 15,  rarity: "common",    color: "#2C3E50" },
  { id: "p-blue",   name: "Blue Jeans",     description: "Everyday comfortable",             category: "pants", goldCost: 20,  rarity: "common",    color: "#2980B9" },
  { id: "p-green",  name: "Cargo Pants",    description: "Always prepared",                  category: "pants", goldCost: 25,  rarity: "common",    color: "#27AE60" },
  { id: "p-purple", name: "Royal Trousers", description: "Royalty in every step",            category: "pants", goldCost: 50,  rarity: "rare",      color: "#8E44AD" },
  { id: "p-red",    name: "Dragon Pants",   description: "Fire in every step",               category: "pants", goldCost: 60,  rarity: "rare",      color: "#C0392B" },
  { id: "p-gold",   name: "Gold Threads",   description: "Pure champion status",             category: "pants", goldCost: 150, rarity: "legendary", color: "#F39C12" },
  // Emotes
  { id: "e-wave",      name: "Wave",        description: "Friendly greeting for friends",   category: "emote", goldCost: 25,  rarity: "common",    color: "#3498DB" },
  { id: "e-bow",       name: "Bow",         description: "Show respect the noble way",      category: "emote", goldCost: 40,  rarity: "rare",      color: "#1ABC9C" },
  { id: "e-flex",      name: "Flex",        description: "Show off those gains",            category: "emote", goldCost: 50,  rarity: "rare",      color: "#E67E22" },
  { id: "e-dance",     name: "Dance",       description: "Feel the rhythm, own the room",  category: "emote", goldCost: 80,  rarity: "rare",      color: "#9B59B6" },
  { id: "e-celebrate", name: "Celebrate",   description: "Victory dance, you earned it",   category: "emote", goldCost: 100, rarity: "epic",      color: "#F1C40F" },
  { id: "e-powup",     name: "Power Up",    description: "Pure energy surge",              category: "emote", goldCost: 150, rarity: "epic",      color: "#E74C3C" },
];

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
  // Avatar
  getAvatarConfig(userId: string): Promise<AvatarConfig | undefined>;
  upsertAvatarConfig(userId: string, config: Partial<InsertAvatarConfig>): Promise<AvatarConfig>;
  getShopItems(): Promise<ShopItem[]>;
  seedShopItems(): Promise<void>;
  getUserItems(userId: string): Promise<UserItem[]>;
  purchaseItem(userId: string, itemId: string): Promise<UserItem>;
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
}

export const storage = new DatabaseStorage();
