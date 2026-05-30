// Regression check for the Player Space save flow and the server-side unlock
// enforcement (PUT /api/player-space → sanitizePlayerSpaceUpdate). Runs against
// the real Express routes (registerRoutes) so changes to the catalog, routes, or
// storage that break level-gating / color validation are caught automatically.
//
// Run with:  npx tsx server/__tests__/playerSpaceFlow.test.ts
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

// ── Catalog items exercised (stable IDs from shared/playerSpaceCatalog.ts) ────
const FREE_BG = "gamer-bedroom";    // background, requiredLevel 1
const LOCKED_BG = "dragon-lair";    // background, requiredLevel 20
const FREE_THEME = "cyber";         // theme,      requiredLevel 1
const LOCKED_THEME = "dragon";      // theme,      requiredLevel 18
const FREE_DECO = "plant";          // decoration, requiredLevel 1
const LOCKED_DECO = "pet-house";    // decoration, requiredLevel 14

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
  const lowbie = `test-ps-low-${randomUUID()}`;
  const champion = `test-ps-champ-${randomUUID()}`;

  try {
    await storage.upsertUser({ id: lowbie, email: `${lowbie}@test.local`, firstName: "Test", lastName: "Lowbie" });
    await storage.upsertUser({ id: champion, email: `${champion}@test.local`, firstName: "Test", lastName: "Champ" });
    await storage.updateUserProgress(lowbie, 0, 1);     // level 1
    await storage.updateUserProgress(champion, 0, 20);  // level 20 (>= every locked item)

    console.log("\nPlayer Space save/unlock regression check\n");

    // 1. Default space loads for a brand-new user (no row persisted yet).
    {
      const r = await api(lowbie, "GET", "/api/player-space");
      check("GET space returns 200 for new user", r.status === 200, `status ${r.status}`);
      check("new space defaults to gamer-bedroom", r.json?.background === FREE_BG, `got ${r.json?.background}`);
    }

    // 2. A low-level user CAN set an unlocked background + theme.
    {
      const r = await api(lowbie, "PUT", "/api/player-space", { background: FREE_BG, theme: FREE_THEME });
      check("set unlocked background+theme -> 200", r.status === 200, `status ${r.status}`);
      check("unlocked background persisted", r.json?.background === FREE_BG, `got ${r.json?.background}`);
      check("unlocked theme persisted", r.json?.theme === FREE_THEME, `got ${r.json?.theme}`);
    }

    // 3. A low-level user is REJECTED when applying a level-locked background.
    {
      const r = await api(lowbie, "PUT", "/api/player-space", { background: LOCKED_BG });
      check("set level-locked background -> 400", r.status === 400, `status ${r.status}`);
      const get = await api(lowbie, "GET", "/api/player-space");
      check("rejected background did not persist", get.json?.background === FREE_BG, `got ${get.json?.background}`);
    }

    // 4. A low-level user is REJECTED when applying a level-locked theme.
    {
      const r = await api(lowbie, "PUT", "/api/player-space", { theme: LOCKED_THEME });
      check("set level-locked theme -> 400", r.status === 400, `status ${r.status}`);
      const get = await api(lowbie, "GET", "/api/player-space");
      check("rejected theme did not persist", get.json?.theme === FREE_THEME, `got ${get.json?.theme}`);
    }

    // 5. An unknown background / theme id is rejected.
    {
      const bg = await api(lowbie, "PUT", "/api/player-space", { background: "does-not-exist" });
      check("set unknown background -> 400", bg.status === 400, `status ${bg.status}`);
      const th = await api(lowbie, "PUT", "/api/player-space", { theme: "does-not-exist" });
      check("set unknown theme -> 400", th.status === 400, `status ${th.status}`);
    }

    // 6a. A low-level user CAN save a set of unlocked decorations.
    {
      const r = await api(lowbie, "PUT", "/api/player-space", {
        decorations: [{ type: FREE_DECO, x: 10, y: 20, scale: 1 }],
      });
      check("save unlocked decorations -> 200", r.status === 200, `status ${r.status}`);
      const types = (r.json?.decorations ?? []).map((d: any) => d.type);
      check("unlocked decoration kept", types.includes(FREE_DECO), `got ${JSON.stringify(types)}`);
    }

    // 6b. A level-locked decoration is REJECTED with a clear message (consistent
    //     with locked backgrounds/themes) instead of being silently dropped, and
    //     the previously-saved decorations are left untouched.
    {
      const r = await api(lowbie, "PUT", "/api/player-space", {
        decorations: [
          { type: FREE_DECO, x: 10, y: 20, scale: 1 },
          { type: LOCKED_DECO, x: 30, y: 40, scale: 1 },
        ],
      });
      check("set level-locked decoration -> 400", r.status === 400, `status ${r.status}`);
      check("locked decoration error names the item", /locked/i.test(r.json?.message ?? ""), `got ${r.json?.message}`);
      const get = await api(lowbie, "GET", "/api/player-space");
      const types = (get.json?.decorations ?? []).map((d: any) => d.type);
      check("rejected decoration did not persist", !types.includes(LOCKED_DECO), `got ${JSON.stringify(types)}`);
      check("prior decorations preserved after rejection", types.includes(FREE_DECO), `got ${JSON.stringify(types)}`);
    }

    // 6c. An unknown decoration id is rejected.
    {
      const r = await api(lowbie, "PUT", "/api/player-space", {
        decorations: [{ type: "does-not-exist", x: 1, y: 1, scale: 1 }],
      });
      check("set unknown decoration -> 400", r.status === 400, `status ${r.status}`);
    }

    // 7. Valid HSL color triplets are accepted; invalid ones are rejected.
    {
      const ok = await api(lowbie, "PUT", "/api/player-space", {
        primaryColor: "180 75% 35%", accentColor: "57 100% 50%", glowColor: null,
      });
      check("valid color triplets -> 200", ok.status === 200, `status ${ok.status}`);
      check("primaryColor persisted", ok.json?.primaryColor === "180 75% 35%", `got ${ok.json?.primaryColor}`);
      check("glowColor cleared to null", ok.json?.glowColor === null, `got ${ok.json?.glowColor}`);

      const bad = await api(lowbie, "PUT", "/api/player-space", { primaryColor: "not-a-color" });
      check("invalid color triplet -> 400", bad.status === 400, `status ${bad.status}`);
      const get = await api(lowbie, "GET", "/api/player-space");
      check("rejected color did not persist", get.json?.primaryColor === "180 75% 35%", `got ${get.json?.primaryColor}`);
    }

    // 8. A high-level user CAN apply level-locked background, theme and decoration.
    {
      const r = await api(champion, "PUT", "/api/player-space", {
        background: LOCKED_BG,
        theme: LOCKED_THEME,
        decorations: [{ type: LOCKED_DECO, x: 50, y: 50, scale: 1 }],
      });
      check("champion sets locked bg+theme+deco -> 200", r.status === 200, `status ${r.status}`);
      check("locked background applied at level", r.json?.background === LOCKED_BG, `got ${r.json?.background}`);
      check("locked theme applied at level", r.json?.theme === LOCKED_THEME, `got ${r.json?.theme}`);
      const types = (r.json?.decorations ?? []).map((d: any) => d.type);
      check("locked decoration kept at level", types.includes(LOCKED_DECO), `got ${JSON.stringify(types)}`);
    }

    // 9. Layout sanitization: unknown widget ids are dropped and out-of-range
    //    grid coordinates/sizes are clamped to valid ranges (x:0-11, y:0-1000,
    //    w:1-12, h:1-40). A real widget id with absurd geometry survives but is
    //    clamped; a bogus widget id is filtered out entirely.
    {
      const r = await api(lowbie, "PUT", "/api/player-space", {
        layouts: {
          Default: [
            { i: "quests", x: 999, y: -5, w: 100, h: 0 },
            { i: "not-a-widget", x: 0, y: 0, w: 4, h: 4 },
          ],
        },
        activeLayout: "Default",
      });
      check("save layout -> 200", r.status === 200, `status ${r.status}`);
      const items = r.json?.layouts?.Default ?? [];
      const ids = items.map((it: any) => it.i);
      check("unknown widget id dropped from layout", !ids.includes("not-a-widget"), `got ${JSON.stringify(ids)}`);
      check("known widget id kept in layout", ids.includes("quests"), `got ${JSON.stringify(ids)}`);
      const quests = items.find((it: any) => it.i === "quests");
      check("x clamped to max (11)", quests?.x === 11, `got ${quests?.x}`);
      check("y clamped to min (0)", quests?.y === 0, `got ${quests?.y}`);
      check("w clamped to max (12)", quests?.w === 12, `got ${quests?.w}`);
      check("h clamped to min (1)", quests?.h === 1, `got ${quests?.h}`);
    }

    // 10. A non-object `layouts` payload is rejected outright (400) and does not
    //     clobber the previously-saved valid layout.
    {
      const r = await api(lowbie, "PUT", "/api/player-space", { layouts: "not-an-object" });
      check("non-object layouts -> 400", r.status === 400, `status ${r.status}`);
      const arr = await api(lowbie, "PUT", "/api/player-space", { layouts: [] });
      check("array layouts -> 400", arr.status === 400, `status ${arr.status}`);
      const get = await api(lowbie, "GET", "/api/player-space");
      const ids = (get.json?.layouts?.Default ?? []).map((it: any) => it.i);
      check("rejected layouts did not clobber saved layout", ids.includes("quests"), `got ${JSON.stringify(ids)}`);
    }
  } finally {
    // Clean up our seeded users (cascades to player_space + space_likes).
    await db.delete(users).where(inArray(users.id, [lowbie, champion]));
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
