---
name: Avatar System V2
description: How the Level Up IRL avatar/cosmetic system is structured and the rules that must hold across client, server, and renderer.
---

# Avatar System V2

`shared/avatarCatalog.ts` is the single source of truth for the avatar system: appearance
option lists, the `COSMETICS` array, rarity metadata, `resolveAppearance()`, and the
shared unlock helpers (`isItemUnlocked`, `isItemPurchasable`, `EQUIP_SLOTS`). Both the
client builder and the server import from it, and the DB `shopItems` table is seeded from
`COSMETICS`. Add new cosmetics / appearance options here only.

## Unlock / ownership rule (must hold everywhere)
An item is accessible if: `unlockMethod === "free"` OR it's in the user's owned IDs OR
(`unlockMethod === "level"` && userLevel >= requiredLevel). Only `unlockMethod === "coins"`
items are purchasable.

**Why:** The client UI alone is not a trust boundary. A previous review found the equip
(`PUT /api/avatar/config`) and buy (`POST /api/avatar/shop/:id/buy`) endpoints trusted the
client, so users could equip locked items or buy level-gated items with coins.

**How to apply:** Server routes must call `isItemUnlocked` (validate every equipped slot in
the config upsert) and `isItemPurchasable` (reject non-coins items in buy) using the shared
helpers — never re-implement the rule inline. Keep the UI checks in sync with the same
helpers so client and server agree.

## Currency naming
DB column / API field stays `gold`. UI copy says "Level Coins". Do not rename the column.

## Renderer
`AvatarDisplay.tsx` draws a code-only layered SVG humanoid, `viewBox 0 0 200 340`, head
center at x=100/y=58. It accepts either a raw config or a resolved `AvatarAppearance`
(normalizes by detecting the `top` key). Emote layers use a wrapper class `emote-{style}`
whose keyframes live in `client/src/index.css`; every catalog emote style needs a matching
CSS class there or the animation silently no-ops.
