// Reference: blueprint:javascript_log_in_with_replit
import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertHabitSchema, insertDailyCompletionSchema, insertMoodSchema, insertReflectionSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Habit routes
  app.post('/api/habits', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const habitData = insertHabitSchema.parse({ ...req.body, userId });
      const habit = await storage.createHabit(habitData);
      res.json(habit);
    } catch (error: any) {
      console.error("Error creating habit:", error);
      res.status(400).json({ message: error.message || "Failed to create habit" });
    }
  });

  app.get('/api/habits', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const habits = await storage.getUserHabits(userId);
      res.json(habits);
    } catch (error) {
      console.error("Error fetching habits:", error);
      res.status(500).json({ message: "Failed to fetch habits" });
    }
  });

  app.delete('/api/habits/:id', isAuthenticated, async (req: any, res) => {
    try {
      await storage.deleteHabit(req.params.id);
      res.json({ message: "Habit deleted successfully" });
    } catch (error) {
      console.error("Error deleting habit:", error);
      res.status(500).json({ message: "Failed to delete habit" });
    }
  });

  // Daily completion routes
  app.post('/api/completions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const completionData = insertDailyCompletionSchema.parse({ ...req.body, userId });
      const completion = await storage.createCompletion(completionData);
      
      // Update user XP and level
      const user = await storage.getUser(userId);
      if (user) {
        const newTotalXP = user.totalXP + completionData.xpEarned;
        const newLevel = Math.floor(newTotalXP / 1000) + 1;
        await storage.updateUserProgress(userId, newTotalXP, newLevel);
      }
      
      res.json(completion);
    } catch (error: any) {
      console.error("Error creating completion:", error);
      res.status(400).json({ message: error.message || "Failed to create completion" });
    }
  });

  app.get('/api/completions/:date', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const completions = await storage.getCompletionsForDate(userId, req.params.date);
      res.json(completions);
    } catch (error) {
      console.error("Error fetching completions:", error);
      res.status(500).json({ message: "Failed to fetch completions" });
    }
  });

  app.delete('/api/completions/:habitId/:date', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { habitId, date } = req.params;
      
      // Get the completion to know how much XP to subtract
      const completions = await storage.getCompletionsForDate(userId, date);
      const completion = completions.find(c => c.habitId === habitId);
      
      if (completion) {
        await storage.deleteCompletion(userId, habitId, date);
        
        // Update user XP and level
        const user = await storage.getUser(userId);
        if (user) {
          const newTotalXP = Math.max(0, user.totalXP - completion.xpEarned);
          const newLevel = Math.floor(newTotalXP / 1000) + 1;
          await storage.updateUserProgress(userId, newTotalXP, newLevel);
        }
      }
      
      res.json({ message: "Completion deleted successfully" });
    } catch (error) {
      console.error("Error deleting completion:", error);
      res.status(500).json({ message: "Failed to delete completion" });
    }
  });

  // Mood routes
  app.post('/api/moods', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Check if mood for this date already exists
      const existingMood = await storage.getMoodForDate(userId, req.body.moodDate);
      
      if (existingMood) {
        // Update existing mood
        const moodData = insertMoodSchema.parse(req.body);
        const updatedMood = await storage.updateMood(existingMood.id, moodData);
        res.json(updatedMood);
      } else {
        // Create new mood
        const moodData = insertMoodSchema.parse({ ...req.body, userId });
        const mood = await storage.createMood(moodData);
        
        // If mood has emotional XP, update user's total XP
        if (mood.emotionalXP > 0) {
          const user = await storage.getUser(userId);
          if (user) {
            const newTotalXP = user.totalXP + mood.emotionalXP;
            const newLevel = Math.floor(newTotalXP / 1000) + 1;
            await storage.updateUserProgress(userId, newTotalXP, newLevel);
          }
        }
        
        res.json(mood);
      }
    } catch (error: any) {
      console.error("Error creating/updating mood:", error);
      res.status(400).json({ message: error.message || "Failed to save mood" });
    }
  });

  app.get('/api/moods/:date', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const mood = await storage.getMoodForDate(userId, req.params.date);
      res.json(mood || null);
    } catch (error) {
      console.error("Error fetching mood:", error);
      res.status(500).json({ message: "Failed to fetch mood" });
    }
  });

  app.get('/api/moods/recent/:days', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const days = parseInt(req.params.days) || 7;
      const moods = await storage.getRecentMoods(userId, days);
      res.json(moods);
    } catch (error) {
      console.error("Error fetching recent moods:", error);
      res.status(500).json({ message: "Failed to fetch moods" });
    }
  });

  // Reflection routes
  app.post('/api/reflections', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Check if reflection for this date already exists
      const existingReflection = await storage.getReflectionForDate(userId, req.body.reflectionDate);
      
      if (existingReflection) {
        // Update existing reflection
        const updatedReflection = await storage.updateReflection(existingReflection.id, req.body.content);
        res.json(updatedReflection);
      } else {
        // Create new reflection
        const reflectionData = insertReflectionSchema.parse({ ...req.body, userId });
        const reflection = await storage.createReflection(reflectionData);
        res.json(reflection);
      }
    } catch (error: any) {
      console.error("Error creating/updating reflection:", error);
      res.status(400).json({ message: error.message || "Failed to save reflection" });
    }
  });

  app.get('/api/reflections/:date', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const reflection = await storage.getReflectionForDate(userId, req.params.date);
      res.json(reflection || null);
    } catch (error) {
      console.error("Error fetching reflection:", error);
      res.status(500).json({ message: "Failed to fetch reflection" });
    }
  });

  app.get('/api/reflections/recent/:limit', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const limit = parseInt(req.params.limit) || 10;
      const reflections = await storage.getRecentReflections(userId, limit);
      res.json(reflections);
    } catch (error) {
      console.error("Error fetching recent reflections:", error);
      res.status(500).json({ message: "Failed to fetch reflections" });
    }
  });

  // Streak management route
  app.post('/api/streak/check', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const today = new Date().toISOString().split('T')[0];
      
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const lastActive = user.lastActiveDate;
      let newStreak = user.currentStreak;
      
      if (!lastActive) {
        // First time logging in
        newStreak = 1;
      } else if (lastActive === today) {
        // Already logged in today, no change
        return res.json({ streak: newStreak });
      } else {
        const lastDate = new Date(lastActive);
        const todayDate = new Date(today);
        const diffDays = Math.floor((todayDate.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
        
        if (diffDays === 1) {
          // Consecutive day
          newStreak += 1;
        } else {
          // Streak broken
          newStreak = 1;
        }
      }
      
      await storage.updateUserStreak(userId, newStreak, today);
      res.json({ streak: newStreak });
    } catch (error) {
      console.error("Error checking streak:", error);
      res.status(500).json({ message: "Failed to check streak" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
