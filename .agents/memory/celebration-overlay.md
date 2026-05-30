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

**Why:** they share one celebration state slot; the last effect to run in a
render overwrites the others. Order the level-up detection effect *after* the
quest-completion effect on every page that hosts the overlay, or the level-up
moment silently gets clobbered.

**How to apply:** check effect declaration order whenever adding/editing
celebration triggers on Home and PlayerSpace.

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
