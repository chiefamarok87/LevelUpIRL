// Reference: blueprint:javascript_log_in_with_replit
import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertHabitSchema, insertDailyCompletionSchema, insertMoodSchema, insertReflectionSchema, insertGroupSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  await setupAuth(app);

  // ── Auth ──────────────────────────────────────────────────────────────
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      res.json(user);
    } catch (e) { res.status(500).json({ message: "Failed to fetch user" }); }
  });

  // ── Habits ────────────────────────────────────────────────────────────
  app.post('/api/habits', isAuthenticated, async (req: any, res) => {
    try {
      const habitData = insertHabitSchema.parse({ ...req.body, userId: req.user.claims.sub });
      res.json(await storage.createHabit(habitData));
    } catch (e: any) { res.status(400).json({ message: e.message || "Failed to create habit" }); }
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
    } catch (e) { res.status(500).json({ message: "Failed to delete habit" }); }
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
      }
      res.json(completion);
    } catch (e: any) { res.status(400).json({ message: e.message || "Failed to create completion" }); }
  });

  app.get('/api/completions/:date', isAuthenticated, async (req: any, res) => {
    try {
      res.json(await storage.getCompletionsForDate(req.user.claims.sub, req.params.date));
    } catch (e) { res.status(500).json({ message: "Failed to fetch completions" }); }
  });

  app.get('/api/completions/history/:days', isAuthenticated, async (req: any, res) => {
    try {
      res.json(await storage.getCompletionHistory(req.user.claims.sub, parseInt(req.params.days) || 28));
    } catch (e) { res.status(500).json({ message: "Failed to fetch history" }); }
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
    } catch (e) { res.status(500).json({ message: "Failed to delete completion" }); }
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
        res.json(mood);
      }
    } catch (e: any) { res.status(400).json({ message: e.message || "Failed to save mood" }); }
  });

  app.get('/api/moods/:date', isAuthenticated, async (req: any, res) => {
    try {
      res.json(await storage.getMoodForDate(req.user.claims.sub, req.params.date) || null);
    } catch (e) { res.status(500).json({ message: "Failed to fetch mood" }); }
  });

  app.get('/api/moods/recent/:days', isAuthenticated, async (req: any, res) => {
    try {
      res.json(await storage.getRecentMoods(req.user.claims.sub, parseInt(req.params.days) || 7));
    } catch (e) { res.status(500).json({ message: "Failed to fetch moods" }); }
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
    } catch (e: any) { res.status(400).json({ message: e.message || "Failed to save reflection" }); }
  });

  app.get('/api/reflections/:date', isAuthenticated, async (req: any, res) => {
    try {
      res.json(await storage.getReflectionForDate(req.user.claims.sub, req.params.date) || null);
    } catch (e) { res.status(500).json({ message: "Failed to fetch reflection" }); }
  });

  app.get('/api/reflections/recent/:limit', isAuthenticated, async (req: any, res) => {
    try {
      res.json(await storage.getRecentReflections(req.user.claims.sub, parseInt(req.params.limit) || 10));
    } catch (e) { res.status(500).json({ message: "Failed to fetch reflections" }); }
  });

  // ── Bonus XP ──────────────────────────────────────────────────────────
  app.post('/api/xp/bonus', isAuthenticated, async (req: any, res) => {
    try {
      const { xp } = req.body;
      if (!xp || typeof xp !== 'number' || xp <= 0) return res.status(400).json({ message: "Invalid XP" });
      const user = await storage.awardBonusXP(req.user.claims.sub, xp);
      res.json({ totalXP: user.totalXP, currentLevel: user.currentLevel });
    } catch (e) { res.status(500).json({ message: "Failed to award XP" }); }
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

      if (lastActive === today) {
        return res.json({ streak: newStreak, inRecoveryMode: user.inRecoveryMode });
      }

      const diffDays = Math.floor(
        (new Date(today).getTime() - new Date(lastActive).getTime()) / (1000 * 60 * 60 * 24)
      );

      if (diffDays === 1) {
        if (user.inRecoveryMode) {
          await storage.clearRecoveryMode(userId);
          await storage.updateUserStreak(userId, newStreak, today);
        } else {
          newStreak += 1;
          await storage.updateUserStreak(userId, newStreak, today);
        }
        return res.json({ streak: newStreak, inRecoveryMode: false });
      }

      if (diffDays === 2 && !user.inRecoveryMode) {
        await storage.setRecoveryMode(userId, newStreak, today);
        return res.json({ streak: newStreak, inRecoveryMode: true });
      }

      // Streak broken
      newStreak = 1;
      if (user.inRecoveryMode) await storage.clearRecoveryMode(userId);
      await storage.updateUserStreak(userId, newStreak, today);
      return res.json({ streak: newStreak, inRecoveryMode: false });

    } catch (e) { res.status(500).json({ message: "Failed to check streak" }); }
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
    try {
      res.json(await storage.getFriendships(req.user.claims.sub));
    } catch (e) { res.status(500).json({ message: "Failed to fetch friends" }); }
  });

  app.post('/api/social/friends/:userId', isAuthenticated, async (req: any, res) => {
    try {
      const f = await storage.sendFriendRequest(req.user.claims.sub, req.params.userId);
      res.json(f);
    } catch (e) { res.status(500).json({ message: "Failed to send request" }); }
  });

  app.patch('/api/social/friends/:id/accept', isAuthenticated, async (req: any, res) => {
    try {
      res.json(await storage.respondToFriendRequest(req.params.id, 'accepted'));
    } catch (e) { res.status(500).json({ message: "Failed to accept" }); }
  });

  app.patch('/api/social/friends/:id/decline', isAuthenticated, async (req: any, res) => {
    try {
      res.json(await storage.respondToFriendRequest(req.params.id, 'declined'));
    } catch (e) { res.status(500).json({ message: "Failed to decline" }); }
  });

  app.get('/api/social/leaderboard', isAuthenticated, async (req: any, res) => {
    try {
      res.json(await storage.getFriendsLeaderboard(req.user.claims.sub));
    } catch (e) { res.status(500).json({ message: "Failed to fetch leaderboard" }); }
  });

  // ── Social – Groups ───────────────────────────────────────────────────
  app.get('/api/social/groups', isAuthenticated, async (req: any, res) => {
    try {
      res.json(await storage.getPublicGroups());
    } catch (e) { res.status(500).json({ message: "Failed to fetch groups" }); }
  });

  app.get('/api/social/groups/mine', isAuthenticated, async (req: any, res) => {
    try {
      res.json(await storage.getUserGroups(req.user.claims.sub));
    } catch (e) { res.status(500).json({ message: "Failed to fetch your groups" }); }
  });

  app.post('/api/social/groups', isAuthenticated, async (req: any, res) => {
    try {
      const data = insertGroupSchema.parse({ ...req.body, createdBy: req.user.claims.sub });
      res.json(await storage.createGroup(data));
    } catch (e: any) { res.status(400).json({ message: e.message || "Failed to create group" }); }
  });

  app.post('/api/social/groups/:id/join', isAuthenticated, async (req: any, res) => {
    try {
      const isMember = await storage.isGroupMember(req.params.id, req.user.claims.sub);
      if (isMember) return res.status(400).json({ message: "Already a member" });
      res.json(await storage.joinGroup(req.params.id, req.user.claims.sub));
    } catch (e) { res.status(500).json({ message: "Failed to join group" }); }
  });

  app.post('/api/social/groups/:id/leave', isAuthenticated, async (req: any, res) => {
    try {
      await storage.leaveGroup(req.params.id, req.user.claims.sub);
      res.json({ message: "Left group" });
    } catch (e) { res.status(500).json({ message: "Failed to leave group" }); }
  });

  // ── Social – Messages ─────────────────────────────────────────────────
  app.get('/api/social/messages/dm/:userId', isAuthenticated, async (req: any, res) => {
    try {
      res.json(await storage.getDMMessages(req.user.claims.sub, req.params.userId));
    } catch (e) { res.status(500).json({ message: "Failed to fetch messages" }); }
  });

  app.post('/api/social/messages/dm/:userId', isAuthenticated, async (req: any, res) => {
    try {
      const { content } = req.body;
      if (!content?.trim()) return res.status(400).json({ message: "Empty message" });
      res.json(await storage.sendDMMessage(req.user.claims.sub, req.params.userId, content.trim()));
    } catch (e) { res.status(500).json({ message: "Failed to send message" }); }
  });

  app.get('/api/social/messages/group/:groupId', isAuthenticated, async (req: any, res) => {
    try {
      res.json(await storage.getGroupMessages(req.params.groupId));
    } catch (e) { res.status(500).json({ message: "Failed to fetch messages" }); }
  });

  app.post('/api/social/messages/group/:groupId', isAuthenticated, async (req: any, res) => {
    try {
      const { content } = req.body;
      if (!content?.trim()) return res.status(400).json({ message: "Empty message" });
      const isMember = await storage.isGroupMember(req.params.groupId, req.user.claims.sub);
      if (!isMember) return res.status(403).json({ message: "Not a member" });
      res.json(await storage.sendGroupMessage(req.user.claims.sub, req.params.groupId, content.trim()));
    } catch (e) { res.status(500).json({ message: "Failed to send message" }); }
  });

  const httpServer = createServer(app);
  return httpServer;
}
