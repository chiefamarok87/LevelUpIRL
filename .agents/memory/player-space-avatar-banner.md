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
