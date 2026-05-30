---
name: Reduced motion handling
description: How reduced-motion is sourced, combined, and applied to calm celebration/emote animations
---

Reduced motion has TWO sources that are OR'd together: the OS `prefers-reduced-motion: reduce` media query and an in-app toggle. Both live in the `ReducedMotionProvider` / `useReducedMotion()` context; components must read `reducedMotion` from that context, not their own matchMedia.

The in-app toggle is persisted per-account on `users.reduceMotion` (server-side, via `PATCH /api/auth/user/preferences`) so it follows signed-in players across devices. localStorage (`level-up-irl-reduce-motion`) is a fallback/cache: it seeds initial state to avoid flicker for guests and returning devices, and the account value (from `useAuth().user.reduceMotion`) overwrites it once loaded. Source-of-truth precedence: account value when signed in, else localStorage.

**Why:** Many players can't change OS settings (shared/work devices), so the app needs its own switch, but it must still respect the OS preference.

**How to apply:**
- JS components gate animations on `useReducedMotion().reducedMotion`.
- CSS animations are calmed two ways that must stay in lockstep: the `@media (prefers-reduced-motion: reduce)` block AND a parallel `html.reduce-motion ...` block (the provider toggles the `reduce-motion` class on `<html>` whenever combined state is true). If you add a new animation that should calm, add it to BOTH blocks in `client/src/index.css`.
- Scope intentionally matches the OS behavior: only celebration (`.celebrate-*`, confetti) and companion emotes (`.emote-*`) are calmed. Player Space ambient `ps-*` animations are deliberately left running.

**Testing note:** `ReducedMotionProvider` calls `useAuth()` (react-query), so any test that mounts it MUST wrap it in a `QueryClientProvider` or it throws "No QueryClient set". `celebrationFlow.test.tsx` wraps its SSR render in `QueryClientProvider` for exactly this reason — don't drop that wrapper. The class-toggle/localStorage-persist behavior lives in effects, so it can't be checked via `renderToStaticMarkup`; mount with jsdom + `react-dom/client` + `act` instead (see `server/__tests__/reducedMotionFlow.test.tsx`). Confetti suppression CAN be checked at render time because `useState` initializers (localStorage + matchMedia reads) run during render.
