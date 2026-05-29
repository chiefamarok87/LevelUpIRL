import { sql } from 'drizzle-orm';
import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  varchar,
  boolean,
  date,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  totalXP: integer("total_xp").notNull().default(0),
  currentLevel: integer("current_level").notNull().default(1),
  currentStreak: integer("current_streak").notNull().default(0),
  gold: integer("gold").notNull().default(0),
  lastActiveDate: date("last_active_date"),
  inRecoveryMode: boolean("in_recovery_mode").notNull().default(false),
  recoveryUntil: date("recovery_until"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

export const habits = pgTable("habits", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id, { onDelete: 'cascade' }).notNull(),
  title: text("title").notNull(),
  xpValue: integer("xp_value").notNull(),
  icon: varchar("icon").notNull().default("target"),
  questType: varchar("quest_type").notNull().default("daily"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertHabitSchema = createInsertSchema(habits).omit({ id: true, createdAt: true });
export type InsertHabit = z.infer<typeof insertHabitSchema>;
export type Habit = typeof habits.$inferSelect;

export const dailyCompletions = pgTable("daily_completions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id, { onDelete: 'cascade' }).notNull(),
  habitId: varchar("habit_id").references(() => habits.id, { onDelete: 'cascade' }).notNull(),
  completedDate: date("completed_date").notNull(),
  xpEarned: integer("xp_earned").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertDailyCompletionSchema = createInsertSchema(dailyCompletions).omit({ id: true, createdAt: true });
export type InsertDailyCompletion = z.infer<typeof insertDailyCompletionSchema>;
export type DailyCompletion = typeof dailyCompletions.$inferSelect;

export const moods = pgTable("moods", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id, { onDelete: 'cascade' }).notNull(),
  mood: varchar("mood").notNull(),
  emotionalXP: integer("emotional_xp").notNull().default(0),
  moodDate: date("mood_date").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertMoodSchema = createInsertSchema(moods).omit({ id: true, createdAt: true });
export type InsertMood = z.infer<typeof insertMoodSchema>;
export type Mood = typeof moods.$inferSelect;

export const reflections = pgTable("reflections", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id, { onDelete: 'cascade' }).notNull(),
  content: text("content").notNull(),
  reflectionDate: date("reflection_date").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertReflectionSchema = createInsertSchema(reflections).omit({ id: true, createdAt: true });
export type InsertReflection = z.infer<typeof insertReflectionSchema>;
export type Reflection = typeof reflections.$inferSelect;

// ── Social ────────────────────────────────────────────────────────────────────

export const friendships = pgTable("friendships", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  senderId: varchar("sender_id").references(() => users.id, { onDelete: 'cascade' }).notNull(),
  receiverId: varchar("receiver_id").references(() => users.id, { onDelete: 'cascade' }).notNull(),
  status: varchar("status").notNull().default("pending"),
  createdAt: timestamp("created_at").defaultNow(),
});
export type Friendship = typeof friendships.$inferSelect;

export const groups = pgTable("groups", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  description: text("description"),
  interests: text("interests"),
  icon: varchar("icon").notNull().default("Users"),
  createdBy: varchar("created_by").references(() => users.id, { onDelete: 'cascade' }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});
export const insertGroupSchema = createInsertSchema(groups).omit({ id: true, createdAt: true });
export type InsertGroup = z.infer<typeof insertGroupSchema>;
export type Group = typeof groups.$inferSelect;

export const groupMembers = pgTable("group_members", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  groupId: varchar("group_id").references(() => groups.id, { onDelete: 'cascade' }).notNull(),
  userId: varchar("user_id").references(() => users.id, { onDelete: 'cascade' }).notNull(),
  joinedAt: timestamp("joined_at").defaultNow(),
});
export type GroupMember = typeof groupMembers.$inferSelect;

export const messages = pgTable("messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  senderId: varchar("sender_id").references(() => users.id, { onDelete: 'cascade' }).notNull(),
  recipientId: varchar("recipient_id").references(() => users.id, { onDelete: 'cascade' }),
  groupId: varchar("group_id").references(() => groups.id, { onDelete: 'cascade' }),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});
export type Message = typeof messages.$inferSelect;

// ── Avatar System ──────────────────────────────────────────────────────────────

export const avatarConfig = pgTable("avatar_config", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id, { onDelete: 'cascade' }).unique().notNull(),
  skinTone: varchar("skin_tone").notNull().default("medium"),
  hairStyle: varchar("hair_style").notNull().default("short"),
  hairColor: varchar("hair_color").notNull().default("brown"),
  eyeColor: varchar("eye_color").notNull().default("brown"),
  avatarName: varchar("avatar_name").notNull().default("Hero"),
  equippedHelmet: varchar("equipped_helmet"),
  equippedArmor: varchar("equipped_armor"),
  equippedWeapon: varchar("equipped_weapon"),
  equippedCape: varchar("equipped_cape"),
  equippedAccessory: varchar("equipped_accessory"),
  equippedShirt: varchar("equipped_shirt"),
  equippedPants: varchar("equipped_pants"),
  equippedFace: varchar("equipped_face"),
  equippedEmote: varchar("equipped_emote"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertAvatarConfigSchema = createInsertSchema(avatarConfig).omit({ id: true, updatedAt: true });
export type InsertAvatarConfig = z.infer<typeof insertAvatarConfigSchema>;
export type AvatarConfig = typeof avatarConfig.$inferSelect;

export const shopItems = pgTable("shop_items", {
  id: varchar("id").primaryKey(),
  name: varchar("name").notNull(),
  description: text("description"),
  category: varchar("category").notNull(),
  goldCost: integer("gold_cost").notNull(),
  rarity: varchar("rarity").notNull().default("common"),
  color: varchar("color").notNull().default("#888888"),
});
export type ShopItem = typeof shopItems.$inferSelect;

export const userItems = pgTable("user_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id, { onDelete: 'cascade' }).notNull(),
  itemId: varchar("item_id").references(() => shopItems.id, { onDelete: 'cascade' }).notNull(),
  purchasedAt: timestamp("purchased_at").defaultNow(),
});
export type UserItem = typeof userItems.$inferSelect;
