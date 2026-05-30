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

## Widgets are full-width, content-sized panels (no internal scroll)
Player Space widgets are `w:12` (full width), stack vertically, and their grid-cell HEIGHT is driven by measured content — there is NO internal scroll. `WidgetShell` measures the natural (unstretched) height of an inner wrapper via a `ResizeObserver` and reports it through `onMeasure(widgetId, px)`; `PlayerSpace` converts px→grid rows (`rowHeight 32` + `marginY 12` = 44px/row, small buffer) and uses it as the item `h`, re-stacking `y`. Until the first measurement it falls back to the catalog default `h`. Manual resize is OFF (`isResizable={false}`); widgets are only drag-reorderable.
**Why:** User explicitly, repeatedly objected to scrolling inside widget boxes — boxes must fit their content. There is no `overflow-auto` fallback anymore; sizing to content is the mechanism.
**How to apply:** Keep widgets full-width with responsive horizontal internal layouts (stats `sm:grid-cols-3`, coach `md:grid-cols-2`, achievements `sm:grid-cols-5`). Don't reintroduce `overflow-auto`/`flex-1` scroll areas in `WidgetShell`. Async content (charts/AICoach) re-measures via ResizeObserver and reflows. The measure→setState loop is safe (no-op for <2px delta, stable `useCallback`, measured wrapper is unstretched so cell-height changes don't feed back).

## Saved layouts override DEFAULT_LAYOUTS — normalize on render
Changing `DEFAULT_LAYOUTS` in the catalog does NOT fix existing users/guests: the active layout is persisted (guest localStorage `level-up-irl-player-space`, auth = `playerSpace.layouts` jsonb) and takes precedence. A legacy narrow layout (w<12) keeps rendering as cramped columns.
**Why:** A user reported widgets still vertical/narrow on mobile after the catalog was made full-width — their saved layout still had the old widths.
**How to apply:** `PlayerSpace.tsx` normalizes the active layout on every render (force `x:0`, `w:12`, re-stack `y` by height; reset legacy narrow item heights to catalog default, keep user height only when already `w:12`). Grid uses `resizeHandles={["s"]}` so widgets resize vertically only and can't be made narrow again. The normalized layout only persists back when the user edits (handleLayoutChange early-returns unless `editing`).
