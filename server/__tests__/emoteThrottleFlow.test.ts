// Regression check for the emote-spam throttle on POST /api/avatar/emote.
//
// The endpoint blocks repeated *identical* reactions (same sender, same
// recipient, same emote) within EMOTE_COOLDOWN_MS, returning HTTP 429. Without
// this coverage a future change could silently drop the throttle and let
// players flood their friends again.
//
// Run with:  npx tsx server/__tests__/emoteThrottleFlow.test.ts
//
// Auth note: the app uses Replit OIDC. Instead of driving the full login flow,
// this test injects an authenticated principal via a request header (see
// .agents/memory/replit-oidc-route-testing.md). The injected `req.user`
// survives passport so the real `isAuthenticated` guard passes.

import express from "express";
import { randomUUID } from "crypto";
import { registerRoutes } from "../routes";
import { storage, EMOTE_COOLDOWN_MS } from "../storage";
import { db, pool } from "../db";
import { users, avatarEmotes } from "@shared/schema";
import { and, eq, inArray } from "drizzle-orm";

// ── Tiny assertion harness ───────────────────────────────────────────────────
let passed = 0;
const failures: string[] = [];

function check(name: string, cond: boolean, detail = ""): void {
  if (cond) {
    passed++;
    console.log(`  ok   ${name}`);
  } else {
    failures.push(detail ? `${name} — ${detail}` : name);
    console.log(`  FAIL ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

// ── Emote catalog items exercised (stable IDs from shared/avatarCatalog.ts) ───
const WAVE_ID = "emote-wave";   // coins emote, style "wave"
const WAVE = "wave";
const FLEX_ID = "emote-flex";   // coins emote, style "flex"
const FLEX = "flex";

async function main(): Promise<void> {
  // ── Build an app that mounts the real routes with an injected principal ─────
  const app = express();
  app.use(express.json());
  app.use((req: any, _res, next) => {
    const sub = req.headers["x-test-user"];
    if (typeof sub === "string" && sub) {
      req.user = { claims: { sub }, expires_at: Math.floor(Date.now() / 1000) + 3600 };
      req.isAuthenticated = () => true;
    }
    next();
  });

  const server = await registerRoutes(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const addr = server.address();
  const port = typeof addr === "object" && addr ? addr.port : 0;
  const base = `http://127.0.0.1:${port}`;

  async function api(sub: string, method: string, path: string, body?: unknown) {
    const res = await fetch(base + path, {
      method,
      headers: { "content-type": "application/json", "x-test-user": sub },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    let json: any = null;
    try { json = await res.json(); } catch { /* no body */ }
    return { status: res.status, json };
  }

  // ── Seed isolated state (unique users so we don't touch dev data) ───────────
  const sender = `test-throttle-sender-${randomUUID()}`;
  const friend = `test-throttle-friend-${randomUUID()}`;
  const friend2 = `test-throttle-friend2-${randomUUID()}`;

  try {
    await storage.upsertUser({ id: sender, email: `${sender}@test.local`, firstName: "Test", lastName: "Sender" });
    await storage.upsertUser({ id: friend, email: `${friend}@test.local`, firstName: "Test", lastName: "Friend" });
    await storage.upsertUser({ id: friend2, email: `${friend2}@test.local`, firstName: "Test", lastName: "Friend2" });
    await storage.awardGold(sender, 200); // enough to buy wave (25) + flex (50)

    // Sender owns both wave and flex so we can test "a different emote isn't throttled".
    await storage.purchaseItem(sender, WAVE_ID);
    await storage.purchaseItem(sender, FLEX_ID);

    // Accept friendships so the recipients are valid emote targets.
    const fr1 = await storage.sendFriendRequest(sender, friend);
    await storage.respondToFriendRequest(fr1.id, "accepted");
    const fr2 = await storage.sendFriendRequest(sender, friend2);
    await storage.respondToFriendRequest(fr2.id, "accepted");

    console.log("\nAvatar emote spam-throttle regression check\n");

    // 1. The first wave at a friend goes through (200).
    {
      const r = await api(sender, "POST", "/api/avatar/emote", { recipientId: friend, emote: WAVE });
      check("first wave to friend -> 200", r.status === 200, `status ${r.status}`);
    }

    // 2. The same wave at the same friend, sent again immediately, is throttled (429).
    {
      const r = await api(sender, "POST", "/api/avatar/emote", { recipientId: friend, emote: WAVE });
      check("repeat wave to same friend -> 429", r.status === 429, `status ${r.status}`);
      check("throttle response carries a slow-down message",
        typeof r.json?.message === "string" && /slow down/i.test(r.json.message),
        `got ${JSON.stringify(r.json?.message)}`);
    }

    // 3. A DIFFERENT emote to the same friend is NOT throttled (200).
    {
      const r = await api(sender, "POST", "/api/avatar/emote", { recipientId: friend, emote: FLEX });
      check("different emote to same friend -> 200 (not throttled)", r.status === 200, `status ${r.status}`);
    }

    // 4. The same emote to a DIFFERENT recipient is NOT throttled (200).
    {
      const r = await api(sender, "POST", "/api/avatar/emote", { recipientId: friend2, emote: WAVE });
      check("same emote to a different friend -> 200 (not throttled)", r.status === 200, `status ${r.status}`);
    }

    // 5. After the cooldown window elapses, the same emote is allowed again (200).
    //    Rather than sleep the full EMOTE_COOLDOWN_MS, backdate the existing
    //    sender->friend wave rows past the cooldown window — this exercises the
    //    real `createdAt >= now - EMOTE_COOLDOWN_MS` predicate deterministically.
    {
      const old = new Date(Date.now() - EMOTE_COOLDOWN_MS - 60_000);
      await db.update(avatarEmotes).set({ createdAt: old }).where(and(
        eq(avatarEmotes.senderId, sender),
        eq(avatarEmotes.recipientId, friend),
        eq(avatarEmotes.emote, WAVE),
      ));
      const r = await api(sender, "POST", "/api/avatar/emote", { recipientId: friend, emote: WAVE });
      check("same emote after cooldown elapses -> 200", r.status === 200, `status ${r.status}`);
    }
  } finally {
    // Clean up our seeded users (cascades to friendships + avatar_emotes + user_items).
    await db.delete(users).where(inArray(users.id, [sender, friend, friend2]));
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await pool.end();
  }

  console.log(`\n${passed} passed, ${failures.length} failed`);
  if (failures.length > 0) {
    console.log("Failures:\n - " + failures.join("\n - "));
    process.exit(1);
  }
  process.exit(0);
}

main().catch((err) => {
  console.error("Test run crashed:", err);
  process.exit(1);
});
