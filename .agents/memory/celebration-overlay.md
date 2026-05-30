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
Level/level-detection compares against a previous-value ref. On first load the
level defaults low then jumps to the real value, which would look like a
level-up. A readiness gate suppresses this, but it is best-effort (time-based);
a genuine "user data hydrated" signal would be more robust if this ever
misfires.
