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

## Legacy V1 back-compat (must not regress)
The schema keeps legacy V1 equip columns (`equippedHelmet/Armor/Weapon/Cape/Shirt/Pants/Face`).
`resolveAppearance` must read them as fallbacks when the matching V2 field is empty, mapping IDs
through `LEGACY_EQUIP_MAP` (V1 id → nearest V2 catalog id). Weapons have no V2 slot and are dropped.

**Why:** A review blocked the task because existing users' equipped cosmetics silently fell back
to bare defaults — they lost their visual identity. The mapping preserves a recognizable outfit.

**How to apply:** Never delete the legacy columns or the map without a real data migration. When
adding a V2 layer, also handle any legacy field that should feed it.

## Slot/category consistency
Equipping is validated server-side two ways: `isItemUnlocked` (access) AND `isItemValidForSlot`
(the item's `category` must equal `SLOT_TO_LAYER[slot]`). Without the second check, an unlocked
emote ID could be written into `equippedTop`, producing invalid/garbled render state.

## AI companion + multiplayer presence
The "AI companion" is the user's OWN avatar acting as coach (AICoach on Home), not a
separate NPC — `coachName` uses the avatar's `avatarName`. It emotes via the shared
`AvatarDisplay`/catalog: a transient reaction emote on quest completion (celebrate, or
victory when all quests are cleared) that overrides a subtle persistent idle emote
(meditate when all done, flex at streak >= 7). Multiplayer presence is the Social Play
Space rendering friends' resolved avatars from `/api/avatar/friends`.
**Why:** keeps one identity for the user and reuses the renderer; constantly-looping
showy idles (e.g. rotating `wave`) are distracting, so idle is limited to subtle loops.
**How to apply:** Reaction emotes must guard against the initial data hydration (0 → N
on load) firing a false celebration — gate on a short post-mount "ready" delay. Emote
animation classes in `index.css` loop `infinite`; never use a high-motion emote as a
persistent idle.

## Other durable decisions
- Currency: DB column / API field stays `gold`; UI copy says "Level Coins". Do not rename.
- Rarity tiers are exactly five: common, uncommon, rare, epic, legendary (keep `RARITY_ORDER`,
  `RARITY_META`, and UI filter chips in lockstep with the `Rarity` type).
- Emote layers render via a CSS class `emote-{style}`; every catalog emote style needs a
  matching keyframe class in `client/src/index.css` or the animation silently no-ops.
