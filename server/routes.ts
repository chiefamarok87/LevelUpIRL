// Reference: blueprint:javascript_log_in_with_replit
import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage, SHOP_ITEMS } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { z } from "zod";
import { insertHabitSchema, insertDailyCompletionSchema, insertMoodSchema, insertReflectionSchema, insertGroupSchema, playerSpace } from "@shared/schema";
import { COSMETICS, COSMETICS_BY_ID, isItemUnlocked, isItemPurchasable, isItemValidForSlot, EQUIP_SLOTS, EDITABLE_CONFIG_KEYS } from "@shared/avatarCatalog";
import { BACKGROUNDS_BY_ID, THEMES_BY_ID, DECORATIONS_BY_ID, WIDGET_IDS, isUnlocked as isPsUnlocked, isValidHslTriplet, defaultPlayerSpace } from "@shared/playerSpaceCatalog";

type PlayerSpaceInsert = typeof playerSpace.$inferInsert;

function clampNum(v: unknown, min: number, max: number, fallback: number): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

type PsSanitizeResult =
  | { ok: true; data: Partial<PlayerSpaceInsert> }
  | { ok: false; message: string };

function sanitizePlayerSpaceUpdate(body: any, userLevel: number): PsSanitizeResult {
  const data: Partial<PlayerSpaceInsert> = {};
  if (!body || typeof body !== "object") return { ok: false, message: "Invalid body" };

  if (body.background !== undefined) {
    const bg = BACKGROUNDS_BY_ID[body.background];
    if (!bg) return { ok: false, message: "Unknown background" };
    if (!isPsUnlocked(bg.requiredLevel, userLevel)) return { ok: false, message: `${bg.name} is locked` };
    data.background = bg.id;
  }
  if (body.theme !== undefined) {
    const th = THEMES_BY_ID[body.theme];
    if (!th) return { ok: false, message: "Unknown theme" };
    if (!isPsUnlocked(th.requiredLevel, userLevel)) return { ok: false, message: `${th.name} is locked` };
    data.theme = th.id;
  }
  for (const key of ["primaryColor", "accentColor", "glowColor"] as const) {
    if (body[key] !== undefined) {
      if (body[key] === null || body[key] === "") data[key] = null;
      else if (isValidHslTriplet(body[key])) data[key] = String(body[key]).trim();
      else return { ok: false, message: `Invalid ${key}` };
    }
  }
  if (body.decorations !== undefined) {
    if (!Array.isArray(body.decorations)) return { ok: false, message: "Invalid decorations" };
    const cleanDecorations: any[] = [];
    for (const d of body.decorations.slice(0, 40)) {
      const def = DECORATIONS_BY_ID[d?.type];
      if (!def) return { ok: false, message: "Unknown decoration" };
      if (!isPsUnlocked(def.requiredLevel, userLevel)) return { ok: false, message: `${def.name} is locked` };
      cleanDecorations.push({
        id: typeof d.id === "string" ? d.id : crypto.randomUUID(),
        type: def.id,
        x: clampNum(d.x, 0, 100, 50),
        y: clampNum(d.y, 0, 100, 50),
        scale: clampNum(d.scale, 0.5, 2, 1),
      });
    }
    data.decorations = cleanDecorations;
  }
  if (body.layouts !== undefined) {
    if (typeof body.layouts !== "object" || body.layouts === null || Array.isArray(body.layouts)) {
      return { ok: false, message: "Invalid layouts" };
    }
    const cleanLayouts: Record<string, any[]> = {};
    for (const [name, items] of Object.entries(body.layouts).slice(0, 20)) {
      if (!Array.isArray(items)) continue;
      cleanLayouts[String(name).slice(0, 40)] = items
        .filter((it: any) => WIDGET_IDS.includes(it?.i))
        .map((it: any) => ({
          i: it.i,
          x: clampNum(it.x, 0, 11, 0),
          y: clampNum(it.y, 0, 1000, 0),
          w: clampNum(it.w, 1, 12, 3),
          h: clampNum(it.h, 1, 40, 4),
          ...(it.minW != null ? { minW: clampNum(it.minW, 1, 12, 2) } : {}),
          ...(it.minH != null ? { minH: clampNum(it.minH, 1, 40, 3) } : {}),
        }));
    }
    data.layouts = cleanLayouts;
  }
  if (body.activeLayout !== undefined) {
    data.activeLayout = String(body.activeLayout).slice(0, 40);
  }
  return { ok: true, data };
}

export async function registerRoutes(app: Express): Promise<Server> {
  await setupAuth(app);
  await storage.seedShopItems();

  // ── Auth ──────────────────────────────────────────────────────────────
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      res.json(await storage.getUser(req.user.claims.sub));
    } catch (e) { res.status(500).json({ message: "Failed to fetch user" }); }
  });

  app.patch('/api/auth/user/preferences', isAuthenticated, async (req: any, res) => {
    try {
      const { reduceMotion } = z.object({ reduceMotion: z.boolean() }).parse(req.body);
      res.json(await storage.setReduceMotion(req.user.claims.sub, reduceMotion));
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });

  // ── Habits ────────────────────────────────────────────────────────────
  app.post('/api/habits', isAuthenticated, async (req: any, res) => {
    try {
      const data = insertHabitSchema.parse({ ...req.body, userId: req.user.claims.sub });
      res.json(await storage.createHabit(data));
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });

  app.get('/api/habits', isAuthenticated, async (req: any, res) => {
    try {
      res.json(await storage.getUserHabits(req.user.claims.sub));
    } catch (e) { res.status(500).json({ message: "Failed to fetch habits" }); }
  });

  app.delete('/api/habits/:id', isAuthenticated, async (req: any, res) => {
    try {
      await storage.deleteHabit(req.params.id);
      res.json({ message: "Deleted" });
    } catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  // ── Completions ───────────────────────────────────────────────────────
  app.post('/api/completions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const data = insertDailyCompletionSchema.parse({ ...req.body, userId });
      const completion = await storage.createCompletion(data);
      const user = await storage.getUser(userId);
      if (user) {
        const newXP = user.totalXP + data.xpEarned;
        await storage.updateUserProgress(userId, newXP, Math.floor(newXP / 1000) + 1);
        await storage.awardGold(userId, Math.max(1, Math.ceil(data.xpEarned / 10)));
      }
      res.json(completion);
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });

  app.get('/api/completions/:date', isAuthenticated, async (req: any, res) => {
    try {
      res.json(await storage.getCompletionsForDate(req.user.claims.sub, req.params.date));
    } catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  app.get('/api/completions/history/:days', isAuthenticated, async (req: any, res) => {
    try {
      res.json(await storage.getCompletionHistory(req.user.claims.sub, parseInt(req.params.days) || 28));
    } catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  app.delete('/api/completions/:habitId/:date', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { habitId, date } = req.params;
      const completions = await storage.getCompletionsForDate(userId, date);
      const completion = completions.find(c => c.habitId === habitId);
      if (completion) {
        await storage.deleteCompletion(userId, habitId, date);
        const user = await storage.getUser(userId);
        if (user) {
          const newXP = Math.max(0, user.totalXP - completion.xpEarned);
          await storage.updateUserProgress(userId, newXP, Math.floor(newXP / 1000) + 1);
        }
      }
      res.json({ message: "Deleted" });
    } catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  // ── Moods ─────────────────────────────────────────────────────────────
  app.post('/api/moods', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const existing = await storage.getMoodForDate(userId, req.body.moodDate);
      if (existing) {
        res.json(await storage.updateMood(existing.id, insertMoodSchema.parse(req.body)));
      } else {
        const mood = await storage.createMood(insertMoodSchema.parse({ ...req.body, userId }));
        if (mood.emotionalXP > 0) {
          const user = await storage.getUser(userId);
          if (user) {
            const newXP = user.totalXP + mood.emotionalXP;
            await storage.updateUserProgress(userId, newXP, Math.floor(newXP / 1000) + 1);
          }
        }
        await storage.awardGold(userId, 2);
        res.json(mood);
      }
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });

  app.get('/api/moods/:date', isAuthenticated, async (req: any, res) => {
    try {
      res.json(await storage.getMoodForDate(req.user.claims.sub, req.params.date) || null);
    } catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  app.get('/api/moods/recent/:days', isAuthenticated, async (req: any, res) => {
    try {
      res.json(await storage.getRecentMoods(req.user.claims.sub, parseInt(req.params.days) || 7));
    } catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  // ── Reflections ───────────────────────────────────────────────────────
  app.post('/api/reflections', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const existing = await storage.getReflectionForDate(userId, req.body.reflectionDate);
      if (existing) {
        res.json(await storage.updateReflection(existing.id, req.body.content));
      } else {
        res.json(await storage.createReflection(insertReflectionSchema.parse({ ...req.body, userId })));
      }
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });

  app.get('/api/reflections/:date', isAuthenticated, async (req: any, res) => {
    try {
      res.json(await storage.getReflectionForDate(req.user.claims.sub, req.params.date) || null);
    } catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  app.get('/api/reflections/recent/:limit', isAuthenticated, async (req: any, res) => {
    try {
      res.json(await storage.getRecentReflections(req.user.claims.sub, parseInt(req.params.limit) || 10));
    } catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  // ── Bonus XP ──────────────────────────────────────────────────────────
  app.post('/api/xp/bonus', isAuthenticated, async (req: any, res) => {
    try {
      const { xp } = req.body;
      if (!xp || typeof xp !== 'number' || xp <= 0) return res.status(400).json({ message: "Invalid XP" });
      const user = await storage.awardBonusXP(req.user.claims.sub, xp);
      await storage.awardGold(req.user.claims.sub, 5);
      res.json({ totalXP: user.totalXP, currentLevel: user.currentLevel });
    } catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  // ── Streak ────────────────────────────────────────────────────────────
  app.post('/api/streak/check', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const today = new Date().toISOString().split('T')[0];
      const user = await storage.getUser(userId);
      if (!user) return res.status(404).json({ message: "User not found" });

      const lastActive = user.lastActiveDate;
      let newStreak = user.currentStreak;

      if (!lastActive) {
        newStreak = 1;
        await storage.updateUserStreak(userId, newStreak, today);
        return res.json({ streak: newStreak, inRecoveryMode: false });
      }
      if (lastActive === today) return res.json({ streak: newStreak, inRecoveryMode: user.inRecoveryMode });

      const diffDays = Math.floor((new Date(today).getTime() - new Date(lastActive).getTime()) / (1000 * 60 * 60 * 24));

      if (diffDays === 1) {
        if (user.inRecoveryMode) { await storage.clearRecoveryMode(userId); await storage.updateUserStreak(userId, newStreak, today); }
        else { newStreak += 1; await storage.updateUserStreak(userId, newStreak, today); }
        return res.json({ streak: newStreak, inRecoveryMode: false });
      }
      if (diffDays === 2 && !user.inRecoveryMode) {
        await storage.setRecoveryMode(userId, newStreak, today);
        return res.json({ streak: newStreak, inRecoveryMode: true });
      }
      newStreak = 1;
      if (user.inRecoveryMode) await storage.clearRecoveryMode(userId);
      await storage.updateUserStreak(userId, newStreak, today);
      return res.json({ streak: newStreak, inRecoveryMode: false });
    } catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  // ── Social – Users ────────────────────────────────────────────────────
  app.get('/api/social/users/search', isAuthenticated, async (req: any, res) => {
    try {
      const q = (req.query.q as string) || '';
      if (q.length < 2) return res.json([]);
      res.json(await storage.searchUsers(q, req.user.claims.sub));
    } catch (e) { res.status(500).json({ message: "Search failed" }); }
  });

  // ── Social – Friends ──────────────────────────────────────────────────
  app.get('/api/social/friends', isAuthenticated, async (req: any, res) => {
    try { res.json(await storage.getFriendships(req.user.claims.sub)); }
    catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  app.post('/api/social/friends/:userId', isAuthenticated, async (req: any, res) => {
    try { res.json(await storage.sendFriendRequest(req.user.claims.sub, req.params.userId)); }
    catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  app.patch('/api/social/friends/:id/accept', isAuthenticated, async (req: any, res) => {
    try { res.json(await storage.respondToFriendRequest(req.params.id, 'accepted')); }
    catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  app.patch('/api/social/friends/:id/decline', isAuthenticated, async (req: any, res) => {
    try { res.json(await storage.respondToFriendRequest(req.params.id, 'declined')); }
    catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  app.get('/api/social/leaderboard', isAuthenticated, async (req: any, res) => {
    try { res.json(await storage.getFriendsLeaderboard(req.user.claims.sub)); }
    catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  // ── Social – Groups ───────────────────────────────────────────────────
  app.get('/api/social/groups', isAuthenticated, async (req: any, res) => {
    try { res.json(await storage.getPublicGroups()); }
    catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  app.get('/api/social/groups/mine', isAuthenticated, async (req: any, res) => {
    try { res.json(await storage.getUserGroups(req.user.claims.sub)); }
    catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  app.post('/api/social/groups', isAuthenticated, async (req: any, res) => {
    try {
      const data = insertGroupSchema.parse({ ...req.body, createdBy: req.user.claims.sub });
      res.json(await storage.createGroup(data));
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });

  app.post('/api/social/groups/:id/join', isAuthenticated, async (req: any, res) => {
    try {
      if (await storage.isGroupMember(req.params.id, req.user.claims.sub)) return res.status(400).json({ message: "Already a member" });
      res.json(await storage.joinGroup(req.params.id, req.user.claims.sub));
    } catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  app.post('/api/social/groups/:id/leave', isAuthenticated, async (req: any, res) => {
    try { await storage.leaveGroup(req.params.id, req.user.claims.sub); res.json({ message: "Left" }); }
    catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  // ── Social – Messages ─────────────────────────────────────────────────
  app.get('/api/social/messages/dm/:userId', isAuthenticated, async (req: any, res) => {
    try { res.json(await storage.getDMMessages(req.user.claims.sub, req.params.userId)); }
    catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  app.post('/api/social/messages/dm/:userId', isAuthenticated, async (req: any, res) => {
    try {
      const { content } = req.body;
      if (!content?.trim()) return res.status(400).json({ message: "Empty" });
      res.json(await storage.sendDMMessage(req.user.claims.sub, req.params.userId, content.trim()));
    } catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  app.get('/api/social/messages/group/:groupId', isAuthenticated, async (req: any, res) => {
    try { res.json(await storage.getGroupMessages(req.params.groupId)); }
    catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  app.post('/api/social/messages/group/:groupId', isAuthenticated, async (req: any, res) => {
    try {
      const { content } = req.body;
      if (!content?.trim()) return res.status(400).json({ message: "Empty" });
      if (!(await storage.isGroupMember(req.params.groupId, req.user.claims.sub))) return res.status(403).json({ message: "Not a member" });
      res.json(await storage.sendGroupMessage(req.user.claims.sub, req.params.groupId, content.trim()));
    } catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  // ── Avatar ────────────────────────────────────────────────────────────
  app.get('/api/avatar/config', isAuthenticated, async (req: any, res) => {
    try {
      const cfg = await storage.getAvatarConfig(req.user.claims.sub);
      res.json(cfg || {
        userId: req.user.claims.sub, avatarName: 'Hero',
        bodyType: 'average', height: 'medium', skinTone: 'tone-08',
        hairStyle: 'short', hairColor: 'brown', eyeColor: 'brown',
        eyeStyle: 'round', eyebrowStyle: 'natural', noseStyle: 'soft', mouthStyle: 'smile', facialHair: 'none',
        equippedTop: null, equippedBottom: null, equippedFootwear: null, equippedHeadwear: null,
        equippedAccessory: null, equippedMask: null, equippedBack: null, equippedEffect: null, equippedEmote: null,
      });
    } catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  app.put('/api/avatar/config', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const [user, owned] = await Promise.all([
        storage.getUser(userId),
        storage.getUserItems(userId),
      ]);
      const ownedIds = owned.map(i => i.itemId);
      const userLevel = user?.currentLevel ?? 1;
      for (const slot of EQUIP_SLOTS) {
        const id = (req.body as any)[slot];
        if (id == null) continue;
        const item = COSMETICS_BY_ID[id];
        if (!item) return res.status(400).json({ message: `Unknown item: ${id}` });
        if (!isItemValidForSlot(item, slot)) {
          return res.status(400).json({ message: `${item.name} cannot be equipped in ${slot}` });
        }
        if (!isItemUnlocked(item, ownedIds, userLevel)) {
          return res.status(403).json({ message: `${item.name} is not unlocked` });
        }
      }
      // Allowlist only V2-editable keys so legacy equip columns (which bypass the
      // unlock/slot checks above) cannot be written via a side channel.
      const sanitized: Record<string, unknown> = {};
      for (const key of EDITABLE_CONFIG_KEYS) {
        if (key in req.body) sanitized[key] = (req.body as any)[key];
      }
      res.json(await storage.upsertAvatarConfig(userId, sanitized));
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });

  app.get('/api/avatar/shop', isAuthenticated, async (_req, res) => {
    try { res.json(SHOP_ITEMS); }
    catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  app.get('/api/avatar/items', isAuthenticated, async (req: any, res) => {
    try { res.json(await storage.getUserItems(req.user.claims.sub)); }
    catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  app.post('/api/avatar/shop/:itemId/buy', isAuthenticated, async (req: any, res) => {
    try {
      const item = COSMETICS_BY_ID[req.params.itemId];
      if (!item) return res.status(404).json({ message: "Item not found" });
      if (!isItemPurchasable(item)) return res.status(400).json({ message: "This item is not for sale" });
      const owned = await storage.getUserItems(req.user.claims.sub);
      if (owned.some(i => i.itemId === item.id)) return res.status(400).json({ message: "Already owned" });
      const ui = await storage.purchaseItem(req.user.claims.sub, item.id);
      const updatedUser = await storage.getUser(req.user.claims.sub);
      res.json({ userItem: ui, gold: updatedUser?.gold ?? 0 });
    } catch (e: any) { res.status(400).json({ message: e.message || "Purchase failed" }); }
  });

  app.get('/api/avatar/friends', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const friendships = await storage.getFriendships(userId);
      const accepted = friendships.filter((f: any) => f.status === 'accepted');
      const result = await Promise.all(
        accepted.map(async (f: any) => {
          const friend = f.otherUser;
          if (!friend) return null;
          const config = await storage.getAvatarConfig(friend.id);
          return { user: friend, config: config || null };
        })
      );
      res.json(result.filter(Boolean));
    } catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  // ── Avatar emotes (react at friends in the play space) ───────────────────
  app.get('/api/avatar/emotes', isAuthenticated, async (req: any, res) => {
    try { res.json(await storage.getRecentEmotes(req.user.claims.sub)); }
    catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  // Emotes received since the user last viewed their reactions, so they can
  // catch up on anything that arrived while they were away.
  app.get('/api/avatar/emotes/missed', isAuthenticated, async (req: any, res) => {
    try { res.json(await storage.getMissedEmotes(req.user.claims.sub)); }
    catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  // A persistent history of reactions the user has received (not just unseen
  // ones), newest-first and capped. Supports `?before=<ISO>` cursor pagination.
  app.get('/api/avatar/emotes/history', isAuthenticated, async (req: any, res) => {
    try {
      const limitRaw = parseInt(String(req.query.limit ?? ''), 10);
      const limit = Math.min(Math.max(Number.isFinite(limitRaw) ? limitRaw : 20, 1), 50);
      const beforeRaw = req.query.before ? new Date(String(req.query.before)) : undefined;
      const before = beforeRaw && !isNaN(beforeRaw.getTime()) ? beforeRaw : undefined;
      res.json(await storage.getEmoteHistory(req.user.claims.sub, limit, before));
    } catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  app.post('/api/avatar/emotes/seen', isAuthenticated, async (req: any, res) => {
    try { await storage.markEmotesSeen(req.user.claims.sub); res.json({ ok: true }); }
    catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  app.post('/api/avatar/emote', isAuthenticated, async (req: any, res) => {
    try {
      const senderId = req.user.claims.sub;
      const { recipientId, emote } = req.body ?? {};
      if (typeof recipientId !== 'string' || typeof emote !== 'string') {
        return res.status(400).json({ message: "recipientId and emote are required" });
      }
      if (recipientId === senderId) return res.status(400).json({ message: "You can't emote at yourself" });

      // The emote must be a real emote cosmetic and unlocked for the sender.
      const item = COSMETICS.find(c => c.category === 'emote' && c.style === emote);
      if (!item) return res.status(400).json({ message: "Unknown emote" });

      const [user, owned, friendships] = await Promise.all([
        storage.getUser(senderId),
        storage.getUserItems(senderId),
        storage.getFriendships(senderId),
      ]);
      if (!isItemUnlocked(item, owned.map(i => i.itemId), user?.currentLevel ?? 1)) {
        return res.status(403).json({ message: `${item.name} is not unlocked` });
      }
      const isFriend = friendships.some((f: any) =>
        f.status === 'accepted' && (f.senderId === recipientId || f.receiverId === recipientId),
      );
      if (!isFriend) return res.status(403).json({ message: "You can only emote at friends" });

      // Throttle repeated identical reactions so a friend can't be flooded.
      if (await storage.isEmoteOnCooldown(senderId, recipientId, emote)) {
        return res.status(429).json({ message: "Slow down — you just sent that emote" });
      }

      res.json(await storage.sendEmote(senderId, recipientId, emote));
    } catch (e: any) { res.status(400).json({ message: e.message || "Failed" }); }
  });

  // ── Player Space ────────────────────────────────────────────────────────
  app.get('/api/player-space', isAuthenticated, async (req: any, res) => {
    try {
      const ps = await storage.getPlayerSpace(req.user.claims.sub);
      res.json(ps || { userId: req.user.claims.sub, ...defaultPlayerSpace() });
    } catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  app.put('/api/player-space', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      const result = sanitizePlayerSpaceUpdate(req.body, user?.currentLevel ?? 1);
      if (!result.ok) return res.status(400).json({ message: result.message });
      res.json(await storage.upsertPlayerSpace(userId, result.data));
    } catch (e: any) { res.status(400).json({ message: e.message || "Failed" }); }
  });

  app.get('/api/player-space/:userId', isAuthenticated, async (req: any, res) => {
    try {
      const targetId = req.params.userId;
      const [owner, ps, avatar] = await Promise.all([
        storage.getUser(targetId),
        storage.getPlayerSpace(targetId),
        storage.getAvatarConfig(targetId),
      ]);
      if (!owner) return res.status(404).json({ message: "Player not found" });
      res.json({
        owner: {
          id: owner.id,
          firstName: owner.firstName,
          lastName: owner.lastName,
          profileImageUrl: owner.profileImageUrl,
          currentLevel: owner.currentLevel,
          currentStreak: owner.currentStreak,
          totalXP: owner.totalXP,
        },
        space: ps || { userId: targetId, ...defaultPlayerSpace() },
        avatar: avatar || null,
      });
    } catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  app.post('/api/player-space/:userId/like', isAuthenticated, async (req: any, res) => {
    try {
      const likerId = req.user.claims.sub;
      const ownerId = req.params.userId;
      if (ownerId === likerId) return res.status(400).json({ message: "You can't like your own space" });
      const owner = await storage.getUser(ownerId);
      if (!owner) return res.status(404).json({ message: "Player not found" });
      const { likes, alreadyLiked } = await storage.likeSpace(ownerId, likerId);
      res.json({ likes, alreadyLiked });
    } catch (e) { res.status(500).json({ message: "Failed" }); }
  });

  const httpServer = createServer(app);
  return httpServer;
}
