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

## Cross-render clobber (the priority guard exists for a reason)
A single completion is reported by **two independent React Query refetches**
(`/api/completions` and `/api/auth/user`) that can settle in **separate
renders**. The evaluator advances its baseline every render, so the two queries
arriving in two renders produce two celebration events one after the other:
e.g. level query first → `levelup`, then the trailing completion-count bump →
`all`. The naive "always `setCelebration(next)`" then **overwrites the level-up
with the lower "all quests cleared"**, and the outcome flips with query order
(nondeterministic / flaky). The pure `evaluateMilestone` tests never caught this
because each call takes ONE combined snapshot and never sees the two-render
interleaving.

**Fix:** the shared slot (`client/src/hooks/useCelebrationSlot.ts`, used by both
Home and PlayerSpace) keeps an `activePriorityRef` and only ever **upgrades**
the on-screen celebration (`celebrationPriority`: quest 1 < all 2 < levelup 3),
never downgrades, resetting to 0 on dismiss. So a trailing lower-priority event
can't replace a higher one already showing; a trailing higher one still wins.

**How to apply:** put any celebration whose inputs come from more than one query
through `useCelebrationSlot` (don't hand-roll a `setCelebration` effect per
page). Lifecycle regression coverage lives in
`server/__tests__/celebrationClobberFlow.test.tsx` — a jsdom + react-dom/client
+ act test that drives the renders one prop-change at a time (the only way to
reproduce the interleaving). Pure single-snapshot tests cannot.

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
