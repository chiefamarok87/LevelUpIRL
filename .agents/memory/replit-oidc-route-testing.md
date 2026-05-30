---
name: Testing Replit OIDC-guarded Express routes without real login
description: How committed integration tests authenticate against routes behind Replit OIDC + passport without driving the OIDC flow.
---

# Testing Replit OIDC-guarded Express routes

To exercise real route handlers (the ones registered by `registerRoutes`) in a committed
Node/tsx integration test without performing the OIDC login flow, inject the authenticated
principal via a request header and a middleware added **before** `registerRoutes`:

```ts
app.use((req, _res, next) => {
  const sub = req.headers["x-test-user"];
  if (typeof sub === "string" && sub) {
    req.user = { claims: { sub }, expires_at: Math.floor(Date.now()/1000) + 3600 };
    req.isAuthenticated = () => true;
  }
  next();
});
const server = await registerRoutes(app); // still runs setupAuth + OIDC discovery
```

**Why it works:** passport's `initialize()` sets `req.isAuthenticated = req.isAuthenticated || ...`
(it keeps a pre-set one), and its session strategy *passes through* (leaves `req.user` untouched)
when there is no session. So the injected `req.user`/`isAuthenticated` survive to the handlers, and
the app's real `isAuthenticated` guard (checks `req.isAuthenticated()` + `user.expires_at`) passes.

**How to apply:**
- `registerRoutes` still calls `setupAuth`, which does live OIDC discovery (needs REPLIT_DOMAINS,
  REPL_ID, SESSION_SECRET, DATABASE_URL). This is the same network call the dev server makes, so it
  works in-environment but is a real dependency.
- Listen on port 0 (ephemeral) so the test never collides with the dev workflow.
- Seed/clean state by importing `server/storage` + `server/db` directly; use unique user ids
  (`crypto.randomUUID()`) and delete them in a `finally` (FK cascades clear avatar_config/user_items).
- End with `pool.end()` and `server.close()` or the process hangs.
