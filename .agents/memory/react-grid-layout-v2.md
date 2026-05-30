---
name: react-grid-layout v2 legacy entry
description: How to get the v1-style WidthProvider API when react-grid-layout v2 is installed
---

The installed `react-grid-layout` is v2.x, whose main export dropped
`WidthProvider` and switched to a complex gridConfig API. The v1-compatible
API (WidthProvider, cols, rowHeight, draggableHandle, isDraggable/isResizable,
compactType) is still available via the `react-grid-layout/legacy` entry.

**How to apply:** import `RGL, { WidthProvider } from "react-grid-layout/legacy"`
and wrap `WidthProvider(RGL)`. For CSS, import only
`react-grid-layout/css/styles.css` (it already includes the resizable handles —
do NOT also import react-resizable's css).

**Why:** the @types on disk are for v1, so TypeScript and the legacy runtime
agree only when you use the legacy entry; using the v2 main export forces the
new API and breaks WidthProvider.
