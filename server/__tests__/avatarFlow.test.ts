// Regression check for the avatar buy → equip → save flow and the server-side
// unlock enforcement (PUT /api/avatar/config). Runs against the real Express
// routes (registerRoutes) so changes to the catalog, routes, or storage that
// break ownership / level / slot enforcement are caught automatically.
//
// Run with:  npx tsx server/__tests__/avatarFlow.test.ts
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

// ── Catalog items exercised (stable IDs from shared/avatarCatalog.ts) ─────────
const COINS_TOP = "top-tee-red";       // coins, 20 gold, slot: top
const FREE_BOTTOM = "bot-pants-blue";  // free,  slot: bottom
const UNOWNED_TOP = "top-tee-blue";    // coins, never purchased here
const LEVEL_TOP = "top-armor-phoenix"; // level, requiredLevel 10, slot: top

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
  const buyer = `test-buyer-${randomUUID()}`;
  const champion = `test-champ-${randomUUID()}`;

  try {
    await storage.upsertUser({ id: buyer, email: `${buyer}@test.local`, firstName: "Test", lastName: "Buyer" });
    await storage.upsertUser({ id: champion, email: `${champion}@test.local`, firstName: "Test", lastName: "Champ" });
    await storage.awardGold(buyer, 200);          // gold: 0 -> 200
    await storage.updateUserProgress(buyer, 0, 1);     // level 1
    await storage.updateUserProgress(champion, 0, 20); // level 20 (>= LEVEL_TOP req)

    console.log("\nAvatar buy/equip/unlock regression check\n");

    // 1. Default config loads for a brand-new user.
    {
      const r = await api(buyer, "GET", "/api/avatar/config");
      check("GET config returns 200 for new user", r.status === 200, `status ${r.status}`);
      check("new config has no equipped top", !r.json?.equippedTop, `got ${r.json?.equippedTop}`);
    }

    // 2. Equipping an unowned coins item is rejected (403) before purchase.
    {
      const r = await api(buyer, "PUT", "/api/avatar/config", { equippedTop: COINS_TOP });
      check("equip unowned coins item -> 403", r.status === 403, `status ${r.status}`);
    }

    // 3. Buying a coins item succeeds and debits gold.
    {
      const r = await api(buyer, "POST", `/api/avatar/shop/${COINS_TOP}/buy`);
      check("buy coins item -> 200", r.status === 200, `status ${r.status}`);
      check("gold debited to 180", r.json?.gold === 180, `gold ${r.json?.gold}`);
    }

    // 4. Buying the same item again is rejected.
    {
      const r = await api(buyer, "POST", `/api/avatar/shop/${COINS_TOP}/buy`);
      check("re-buy owned item -> 400", r.status === 400, `status ${r.status}`);
    }

    // 5. Equipping the now-owned item succeeds.
    {
      const r = await api(buyer, "PUT", "/api/avatar/config", { equippedTop: COINS_TOP });
      check("equip owned coins item -> 200", r.status === 200, `status ${r.status}`);
    }

    // 6. The equip persists across a fresh load.
    {
      const r = await api(buyer, "GET", "/api/avatar/config");
      check("equipped top persists across reload", r.json?.equippedTop === COINS_TOP, `got ${r.json?.equippedTop}`);
    }

    // 7. Free items can be equipped without purchase, and persist.
    {
      const put = await api(buyer, "PUT", "/api/avatar/config", { equippedBottom: FREE_BOTTOM });
      check("equip free item -> 200", put.status === 200, `status ${put.status}`);
      const get = await api(buyer, "GET", "/api/avatar/config");
      check("free bottom persists", get.json?.equippedBottom === FREE_BOTTOM, `got ${get.json?.equippedBottom}`);
      check("prior top still equipped after partial update", get.json?.equippedTop === COINS_TOP, `got ${get.json?.equippedTop}`);
    }

    // 8. Equipping a different unowned coins item is rejected (403).
    {
      const r = await api(buyer, "PUT", "/api/avatar/config", { equippedTop: UNOWNED_TOP });
      check("equip other unowned coins item -> 403", r.status === 403, `status ${r.status}`);
    }

    // 9. Equipping a level-locked item the user hasn't reached is rejected (403).
    {
      const r = await api(buyer, "PUT", "/api/avatar/config", { equippedTop: LEVEL_TOP });
      check("equip level-locked item below level -> 403", r.status === 403, `status ${r.status}`);
    }

    // 10. Level-locked items are not purchasable with coins.
    {
      const r = await api(buyer, "POST", `/api/avatar/shop/${LEVEL_TOP}/buy`);
      check("buy level-locked item -> 400 (not for sale)", r.status === 400, `status ${r.status}`);
    }

    // 11. Equipping an item into the wrong slot is rejected (400).
    {
      const r = await api(buyer, "PUT", "/api/avatar/config", { equippedTop: FREE_BOTTOM });
      check("equip bottom into top slot -> 400", r.status === 400, `status ${r.status}`);
      const get = await api(buyer, "GET", "/api/avatar/config");
      check("rejected slot change did not persist", get.json?.equippedTop === COINS_TOP, `got ${get.json?.equippedTop}`);
    }

    // 12. Equipping an unknown item id is rejected (400).
    {
      const r = await api(buyer, "PUT", "/api/avatar/config", { equippedTop: "does-not-exist" });
      check("equip unknown item -> 400", r.status === 400, `status ${r.status}`);
    }

    // 13. A high-level user can equip a level-locked item without owning it.
    {
      const put = await api(champion, "PUT", "/api/avatar/config", { equippedTop: LEVEL_TOP });
      check("equip level-locked item at sufficient level -> 200", put.status === 200, `status ${put.status}`);
      const get = await api(champion, "GET", "/api/avatar/config");
      check("level-unlocked item persists", get.json?.equippedTop === LEVEL_TOP, `got ${get.json?.equippedTop}`);
    }
  } finally {
    // Clean up our seeded users (cascades to avatar_config + user_items).
    await db.delete(users).where(inArray(users.id, [buyer, champion]));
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
