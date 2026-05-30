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
