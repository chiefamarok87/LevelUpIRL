---
name: Celebration overlay variants
description: Design intent and precedence rules for the in-app celebration overlay
---

# CelebrationOverlay

The overlay celebrates progression milestones. A level-up is intentionally the
*biggest* moment and must read as visually distinct from quest completion
(different color language, longer, extra flourish) — crossing a level is the
larger reward in the gamified loop.

## Precedence rule (important)
When a single habit completion both completes a quest AND crosses a level, the
**level-up celebration must win** over the quest/all celebration.

**Why:** the decision now lives in one pure evaluator (`evaluateMilestone` in
`client/src/lib/celebrationLogic.ts`) used by both Home and PlayerSpace. It
checks level-up *before* quest in a single pass, so priority no longer depends
on React effect ordering. (Previously two separate effects encoded priority by
declaration order — fragile, easy to clobber.)

**How to apply:** keep all milestone variants flowing through `evaluateMilestone`
so priority stays explicit; don't reintroduce per-page detection effects.
Regression coverage: `server/__tests__/celebrationFlow.test.tsx` (pure-logic
cases + SSR render of the levelup overlay testids).

## Initial-load false positives
Level/quest detection compares against a previous-value ref. On first load the
value defaults low then jumps to the real value, which would look like a
milestone. The readiness gate is now keyed off **actual load state**, not a
timer: `useUserData` exposes `isLoaded` and `useCompletions` exposes `isLoaded`.
The effect pattern is "first loaded render only records the baseline (no
celebration); later genuine increases celebrate." This is robust on slow
networks (the old 1200ms timer would misfire if data arrived after it).

**How to apply:** any new milestone celebration must gate on the relevant
`isLoaded` flag and use the baseline-on-first-ready pattern — never a setTimeout
readiness gate.
