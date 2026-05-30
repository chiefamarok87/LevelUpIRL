---
name: Reduced motion handling
description: How reduced-motion is sourced, combined, and applied to calm celebration/emote animations
---

Reduced motion has TWO sources that are OR'd together: the OS `prefers-reduced-motion: reduce` media query and an in-app toggle (localStorage key `level-up-irl-reduce-motion`). Both live in the `ReducedMotionProvider` / `useReducedMotion()` context; components must read `reducedMotion` from that context, not their own matchMedia.

**Why:** Many players can't change OS settings (shared/work devices), so the app needs its own switch, but it must still respect the OS preference.

**How to apply:**
- JS components gate animations on `useReducedMotion().reducedMotion`.
- CSS animations are calmed two ways that must stay in lockstep: the `@media (prefers-reduced-motion: reduce)` block AND a parallel `html.reduce-motion ...` block (the provider toggles the `reduce-motion` class on `<html>` whenever combined state is true). If you add a new animation that should calm, add it to BOTH blocks in `client/src/index.css`.
- Scope intentionally matches the OS behavior: only celebration (`.celebrate-*`, confetti) and companion emotes (`.emote-*`) are calmed. Player Space ambient `ps-*` animations are deliberately left running.
