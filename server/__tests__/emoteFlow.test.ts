// Regression check for the emote-sending flow (POST /api/avatar/emote) and the
// server-side guards around it. Runs against the real Express routes
// (registerRoutes) so changes to the catalog, routes, or storage that break
// emote unlock / friendship / self-target enforcement are caught automatically.
//
// Run with:  npx tsx server/__tests__/emoteFlow.test.ts
//
// Auth note: the app uses Replit OIDC. Instead of driving the full login flow,
// this test injects an authenticated principal via a request header. Passport's
// initialize() keeps a pre-set `req.isAuthenticated`, and its session strategy
// passes through when no session exists, so the injected `req.user` survives all
// the way to the route handlers — exercising the real `isAuthenticated` guard.

import express from "express";
import { randomUUID } from "crypto";
import { registerRoutes } from "../routes";
import { storage } from "../storage";
import { db, pool } from "../db";
import { users } from "@shared/schema";
import { inArray } from "drizzle-orm";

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
const OWNED_EMOTE_ID = "emote-wave";       // coins emote, style "wave"
const OWNED_EMOTE_STYLE = "wave";
const LEVEL_EMOTE_STYLE = "victory";       // emote-victory, requiredLevel 10
const UNOWNED_EMOTE_STYLE = "flex";        // coins emote, style "flex" — never purchased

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
  const sender = `test-emote-sender-${randomUUID()}`;
  const friend = `test-emote-friend-${randomUUID()}`;
  const stranger = `test-emote-stranger-${randomUUID()}`;

  try {
    await storage.upsertUser({ id: sender, email: `${sender}@test.local`, firstName: "Test", lastName: "Sender" });
    await storage.upsertUser({ id: friend, email: `${friend}@test.local`, firstName: "Test", lastName: "Friend" });
    await storage.upsertUser({ id: stranger, email: `${stranger}@test.local`, firstName: "Test", lastName: "Stranger" });
    await storage.updateUserProgress(sender, 0, 1); // level 1 (below victory's req 10)
    await storage.awardGold(sender, 100);           // enough to buy the wave emote

    // Sender owns the wave emote but NOT flex; victory stays level-locked at L1.
    await storage.purchaseItem(sender, OWNED_EMOTE_ID);

    // Accept a friendship between sender and friend (stranger stays unrelated).
    const fr = await storage.sendFriendRequest(sender, friend);
    await storage.respondToFriendRequest(fr.id, "accepted");

    console.log("\nAvatar emote send/unlock regression check\n");

    // 1. A malformed request (missing fields) is rejected (400).
    {
      const r = await api(sender, "POST", "/api/avatar/emote", { recipientId: friend });
      check("emote without a style -> 400", r.status === 400, `status ${r.status}`);
    }

    // 2. An unknown emote style is rejected (400) before any unlock checks.
    {
      const r = await api(sender, "POST", "/api/avatar/emote", { recipientId: friend, emote: "not-a-real-emote" });
      check("unknown emote style -> 400", r.status === 400, `status ${r.status}`);
    }

    // 3. Emoting at yourself is rejected (400).
    {
      const r = await api(sender, "POST", "/api/avatar/emote", { recipientId: sender, emote: OWNED_EMOTE_STYLE });
      check("emote at yourself -> 400", r.status === 400, `status ${r.status}`);
    }

    // 4. Sending an unowned coins emote is rejected (403).
    {
      const r = await api(sender, "POST", "/api/avatar/emote", { recipientId: friend, emote: UNOWNED_EMOTE_STYLE });
      check("unowned emote -> 403", r.status === 403, `status ${r.status}`);
    }

    // 5. Sending a level-locked emote below the required level is rejected (403).
    {
      const r = await api(sender, "POST", "/api/avatar/emote", { recipientId: friend, emote: LEVEL_EMOTE_STYLE });
      check("level-locked emote below level -> 403", r.status === 403, `status ${r.status}`);
    }

    // 6. Emoting at a non-friend is rejected (403), even with an unlocked emote.
    {
      const r = await api(sender, "POST", "/api/avatar/emote", { recipientId: stranger, emote: OWNED_EMOTE_STYLE });
      check("emote at non-friend -> 403", r.status === 403, `status ${r.status}`);
    }

    // 7. A valid unlocked emote to an accepted friend succeeds (200)...
    {
      const r = await api(sender, "POST", "/api/avatar/emote", { recipientId: friend, emote: OWNED_EMOTE_STYLE });
      check("unlocked emote to friend -> 200", r.status === 200, `status ${r.status}`);
      check("created emote echoes recipient", r.json?.recipientId === friend, `got ${r.json?.recipientId}`);
      check("created emote echoes style", r.json?.emote === OWNED_EMOTE_STYLE, `got ${r.json?.emote}`);
    }

    // 8. ...and shows up in GET /api/avatar/emotes for the visible crew.
    {
      const r = await api(sender, "GET", "/api/avatar/emotes");
      const list = Array.isArray(r.json) ? r.json : [];
      const found = list.some((e: any) => e.recipientId === friend && e.senderId === sender && e.emote === OWNED_EMOTE_STYLE);
      check("GET emotes returns 200", r.status === 200, `status ${r.status}`);
      check("sent emote appears in recent emotes", found, `list len ${list.length}`);
    }

    // 9. The recipient's persistent reactions history surfaces received emotes,
    //    even after they've been marked "seen" (unlike the missed-emotes feed).
    {
      await api(friend, "POST", "/api/avatar/emotes/seen");
      const r = await api(friend, "GET", "/api/avatar/emotes/history?limit=10");
      const list = Array.isArray(r.json) ? r.json : [];
      const found = list.some((e: any) => e.recipientId === friend && e.senderId === sender && e.emote === OWNED_EMOTE_STYLE);
      check("GET emotes history returns 200", r.status === 200, `status ${r.status}`);
      check("history includes received emote after seen", found, `list len ${list.length}`);
      check("history entry carries senderName", list[0]?.senderName === "Test", `got ${list[0]?.senderName}`);
    }

    // 10. History pagination caps to the requested limit and supports a `before` cursor.
    {
      const r = await api(friend, "GET", "/api/avatar/emotes/history?limit=1");
      const list = Array.isArray(r.json) ? r.json : [];
      check("history respects limit param", list.length <= 1, `len ${list.length}`);
      if (list.length === 1) {
        const before = list[0].createdAt;
        const r2 = await api(friend, "GET", `/api/avatar/emotes/history?limit=10&before=${encodeURIComponent(before)}`);
        const older = Array.isArray(r2.json) ? r2.json : [];
        const allOlder = older.every((e: any) => new Date(e.createdAt) < new Date(before));
        check("history before-cursor returns only older rows", allOlder, `len ${older.length}`);
      }
    }
  } finally {
    // Clean up our seeded users (cascades to friendships + avatar_emotes + user_items).
    await db.delete(users).where(inArray(users.id, [sender, friend, stranger]));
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
