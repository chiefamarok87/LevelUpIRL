// Reference: blueprint:javascript_log_in_with_replit
import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage, SHOP_ITEMS } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertHabitSchema, insertDailyCompletionSchema, insertMoodSchema, insertReflectionSchema, insertGroupSchema } from "@shared/schema";
import { COSMETICS_BY_ID, isItemUnlocked, isItemPurchasable, isItemValidForSlot, EQUIP_SLOTS, EDITABLE_CONFIG_KEYS } from "@shared/avatarCatalog";

export async function registerRoutes(app: Express): Promise<Server> {
  await setupAuth(app);
  await storage.seedShopItems();

  // ── Auth ──────────────────────────────────────────────────────────────
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      res.json(await storage.getUser(req.user.claims.sub));
    } catch (e) { res.status(500).json({ message: "Failed to fetch user" }); }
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

  const httpServer = createServer(app);
  return httpServer;
}
