---
name: Player Space avatar is a hero banner, not a grid widget
description: Why the avatar lives in a top banner instead of the customizable widget grid in Player Space.
---

The avatar in Player Space (`/`) and the public `SpaceView` (`/space/:userId`) is rendered as a full-width **hero banner** at the top of the page, NOT as a draggable react-grid-layout widget. It is intentionally absent from the `WIDGETS` catalog and `DEFAULT_LAYOUTS` in `shared/playerSpaceCatalog.ts`.

**Why:** The avatar SVG has a tall ~200x340 aspect ratio. Inside a fixed-height grid cell it overflowed and cropped the head (looked sloppy). A banner lets the figure render at its natural height.

**How to apply:**
- Do not re-add `avatar` to `WIDGETS` / `DEFAULT_LAYOUTS` / `WidgetBody`.
- The runtime grid filters out any legacy `i === "avatar"` item (guests' localStorage may still contain one); the server already strips non-`WIDGET_IDS` items from saved layouts on PUT.
- The shared banner markup is `AvatarHero` (exported from `PlayerWidgets.tsx`); `SpaceView` has its own inline equivalent because it uses a different data shape (no `WidgetCtx`).

## Widgets are full-width horizontal panels
Player Space widgets default to `w:12` (full width) and stack vertically; the widget grid is 12-col. Internal content lays out ACROSS the width (e.g. stats = 3 StatsCards in `sm:grid-cols-3`, coach = AICoach+MoodChart in `md:grid-cols-2`, achievements = `sm:grid-cols-5`) so it fits the box height without internal scroll.
**Why:** User found narrow vertical (w:6/w:4) boxes too small — content overflowed and scrolled inside the box, which they disliked. Wide boxes + horizontal internal layout keep content short enough to fit.
**How to apply:** When adding a widget or tuning a layout, keep widgets full-width and prefer responsive horizontal internal layouts; size `h` to fit worst-case content. `WidgetShell` still has `overflow-auto` as a last-resort safety, but the goal is for content to fit without it triggering.

## Saved layouts override DEFAULT_LAYOUTS — normalize on render
Changing `DEFAULT_LAYOUTS` in the catalog does NOT fix existing users/guests: the active layout is persisted (guest localStorage `level-up-irl-player-space`, auth = `playerSpace.layouts` jsonb) and takes precedence. A legacy narrow layout (w<12) keeps rendering as cramped columns.
**Why:** A user reported widgets still vertical/narrow on mobile after the catalog was made full-width — their saved layout still had the old widths.
**How to apply:** `PlayerSpace.tsx` normalizes the active layout on every render (force `x:0`, `w:12`, re-stack `y` by height; reset legacy narrow item heights to catalog default, keep user height only when already `w:12`). Grid uses `resizeHandles={["s"]}` so widgets resize vertically only and can't be made narrow again. The normalized layout only persists back when the user edits (handleLayoutChange early-returns unless `editing`).
