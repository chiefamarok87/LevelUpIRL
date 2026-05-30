---
name: Avatar System V2
description: Architectural rules for the Level Up IRL avatar/cosmetic system that must hold across client, server, and renderer.
---

# Avatar System V2

`shared/avatarCatalog.ts` is the single source of truth for the avatar system (appearance
options, `COSMETICS`, rarity metadata, `resolveAppearance`, and unlock helpers). The client
builder, the server, and the DB `shopItems` seed all consume it. Add cosmetics/options here
only — never re-declare item lists or rules elsewhere.

## Unlock / ownership rule (must hold everywhere)
Accessible if: `free`, OR in the user's owned IDs, OR (`level` && userLevel >= requiredLevel).
Only `coins` items are purchasable.

**Why:** The client UI is not a trust boundary. A review found the equip and buy endpoints
trusted the client, letting users equip locked items or buy level-gated items with coins.

**How to apply:** Server routes must call the shared `isItemUnlocked` (validate every
equipped slot on config upsert) and `isItemPurchasable` (reject non-coins in buy). The Social
play space's owned-emote list must derive from `/api/avatar/items` + the catalog via the same
helper — `/api/avatar/config` does NOT return owned items, so deriving from it shows nothing.

## Other durable decisions
- Currency: DB column / API field stays `gold`; UI copy says "Level Coins". Do not rename.
- Rarity tiers are exactly five: common, uncommon, rare, epic, legendary (keep `RARITY_ORDER`,
  `RARITY_META`, and UI filter chips in lockstep with the `Rarity` type).
- Emote layers render via a CSS class `emote-{style}`; every catalog emote style needs a
  matching keyframe class in `client/src/index.css` or the animation silently no-ops.
