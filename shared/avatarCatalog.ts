// ── Avatar V2 Catalog ───────────────────────────────────────────────────────
// Single source of truth for the layered humanoid avatar system. Imported by
// both the client (builder UI + renderer) and the server (shop seed + API).

export type Rarity = "common" | "uncommon" | "rare" | "epic" | "legendary";

export type CosmeticLayer =
  | "top"
  | "bottom"
  | "footwear"
  | "headwear"
  | "accessory"
  | "mask"
  | "back"
  | "effect"
  | "emote";

export type UnlockMethod = "free" | "coins" | "level";

export interface CosmeticItem {
  id: string;
  name: string;
  description: string;
  category: CosmeticLayer;
  rarity: Rarity;
  goldCost: number;
  color: string;
  style: string;
  unlockMethod: UnlockMethod;
  requiredLevel: number;
}

export interface NamedOption {
  id: string;
  label: string;
}

export interface ColorOption {
  id: string;
  label: string;
  hex: string;
}

// ── Rarity metadata ──────────────────────────────────────────────────────────
export const RARITY_ORDER: Rarity[] = ["common", "uncommon", "rare", "epic", "legendary"];

export const RARITY_META: Record<Rarity, { label: string; hex: string; glow: string }> = {
  common:    { label: "Common",    hex: "#94A3B8", glow: "rgba(148,163,184,0.0)"  },
  uncommon:  { label: "Uncommon",  hex: "#22C55E", glow: "rgba(34,197,94,0.40)"   },
  rare:      { label: "Rare",      hex: "#3B82F6", glow: "rgba(59,130,246,0.45)"  },
  epic:      { label: "Epic",      hex: "#A855F7", glow: "rgba(168,85,247,0.55)"  },
  legendary: { label: "Legendary", hex: "#F59E0B", glow: "rgba(245,158,11,0.65)"  },
};

// ── Base body customization ──────────────────────────────────────────────────
export type BodyType = "slim" | "average" | "athletic" | "muscular" | "heavyset";
export type Height = "short" | "medium" | "tall";

export const BODY_TYPES: NamedOption[] = [
  { id: "slim",     label: "Slim" },
  { id: "average",  label: "Average" },
  { id: "athletic", label: "Athletic" },
  { id: "muscular", label: "Muscular" },
  { id: "heavyset", label: "Heavyset" },
];

export const HEIGHTS: NamedOption[] = [
  { id: "short",  label: "Short" },
  { id: "medium", label: "Medium" },
  { id: "tall",   label: "Tall" },
];

// 24 skin tones spanning a wide, inclusive range (base color; shading derived).
export const SKIN_TONES: ColorOption[] = [
  { id: "tone-01", label: "Porcelain",   hex: "#FBE7D8" },
  { id: "tone-02", label: "Ivory",       hex: "#F7DCC4" },
  { id: "tone-03", label: "Fair",        hex: "#F2CBA8" },
  { id: "tone-04", label: "Light",       hex: "#EDBE99" },
  { id: "tone-05", label: "Cream",       hex: "#E8B58A" },
  { id: "tone-06", label: "Peach",       hex: "#E2A878" },
  { id: "tone-07", label: "Sand",        hex: "#D89E6B" },
  { id: "tone-08", label: "Honey",       hex: "#CF9259" },
  { id: "tone-09", label: "Golden",      hex: "#C2854C" },
  { id: "tone-10", label: "Tan",         hex: "#B5793F" },
  { id: "tone-11", label: "Amber",       hex: "#A86C36" },
  { id: "tone-12", label: "Caramel",     hex: "#9A5F2C" },
  { id: "tone-13", label: "Bronze",      hex: "#8C5325" },
  { id: "tone-14", label: "Chestnut",    hex: "#7E481F" },
  { id: "tone-15", label: "Sienna",      hex: "#6F3E1A" },
  { id: "tone-16", label: "Mahogany",    hex: "#613516" },
  { id: "tone-17", label: "Cocoa",       hex: "#542E13" },
  { id: "tone-18", label: "Espresso",    hex: "#472710" },
  { id: "tone-19", label: "Umber",       hex: "#3C220E" },
  { id: "tone-20", label: "Ebony",       hex: "#311C0C" },
  { id: "tone-21", label: "Rose",        hex: "#F0C6B5" },
  { id: "tone-22", label: "Olive",       hex: "#C7A06A" },
  { id: "tone-23", label: "Warm Tan",    hex: "#B98A55" },
  { id: "tone-24", label: "Deep Olive",  hex: "#8A6B3A" },
  // legacy aliases (kept so older saved configs still resolve)
  { id: "light",  label: "Light",  hex: "#EDBE99" },
  { id: "tan",    label: "Tan",    hex: "#B5793F" },
  { id: "medium", label: "Medium", hex: "#CF9259" },
  { id: "brown",  label: "Brown",  hex: "#7E481F" },
  { id: "dark",   label: "Dark",   hex: "#472710" },
];

export const HAIR_COLORS: ColorOption[] = [
  { id: "black",     label: "Black",      hex: "#1C1C22" },
  { id: "darkbrown", label: "Dark Brown", hex: "#3A2417" },
  { id: "brown",     label: "Brown",      hex: "#5C3A21" },
  { id: "chestnut",  label: "Chestnut",   hex: "#7A4A2B" },
  { id: "auburn",    label: "Auburn",     hex: "#8C3B1B" },
  { id: "ginger",    label: "Ginger",     hex: "#C2591E" },
  { id: "blonde",    label: "Blonde",     hex: "#D6A75A" },
  { id: "platinum",  label: "Platinum",   hex: "#E8E0CF" },
  { id: "gray",      label: "Gray",       hex: "#9AA0A6" },
  { id: "white",     label: "White",      hex: "#F1F1F1" },
  { id: "blue",      label: "Electric Blue", hex: "#2D7FF9" },
  { id: "teal",      label: "Teal",       hex: "#16B5A3" },
  { id: "green",     label: "Green",      hex: "#3FA34D" },
  { id: "purple",    label: "Purple",     hex: "#8E44AD" },
  { id: "pink",      label: "Pink",       hex: "#E84393" },
  { id: "red",       label: "Crimson",    hex: "#D63031" },
  { id: "silver",    label: "Silver",     hex: "#C0C6CC" },
];

export const EYE_COLORS: ColorOption[] = [
  { id: "brown",  label: "Brown",  hex: "#5C3A21" },
  { id: "hazel",  label: "Hazel",  hex: "#8A6A2F" },
  { id: "amber",  label: "Amber",  hex: "#B5791F" },
  { id: "green",  label: "Green",  hex: "#3FA34D" },
  { id: "blue",   label: "Blue",   hex: "#2D7FF9" },
  { id: "gray",   label: "Gray",   hex: "#7A8691" },
  { id: "violet", label: "Violet", hex: "#8E44AD" },
  { id: "cyan",   label: "Cyan",   hex: "#16B5C9" },
];

// Style lists — each id maps to a draw routine in the renderer.
export const HAIR_STYLES: NamedOption[] = [
  { id: "none",      label: "Bald" },
  { id: "buzz",      label: "Buzz Cut" },
  { id: "short",     label: "Short" },
  { id: "fade",      label: "Fade" },
  { id: "undercut",  label: "Undercut" },
  { id: "medium",    label: "Medium" },
  { id: "long",      label: "Long" },
  { id: "wavy",      label: "Wavy" },
  { id: "curly",     label: "Curly" },
  { id: "afro",      label: "Afro" },
  { id: "coils",     label: "Tight Coils" },
  { id: "dreads",    label: "Dreadlocks" },
  { id: "cornrows",  label: "Cornrows" },
  { id: "braids",    label: "Braids" },
  { id: "mohawk",    label: "Mohawk" },
  { id: "spiky",     label: "Spiky" },
  { id: "ponytail",  label: "Ponytail" },
  { id: "bun",       label: "Top Knot" },
  { id: "pixie",     label: "Pixie" },
  { id: "bob",       label: "Bob" },
];

export const EYE_STYLES: NamedOption[] = [
  { id: "round",    label: "Round" },
  { id: "almond",   label: "Almond" },
  { id: "narrow",   label: "Narrow" },
  { id: "wide",     label: "Wide" },
  { id: "sleepy",   label: "Sleepy" },
  { id: "sharp",    label: "Sharp" },
];

export const EYEBROW_STYLES: NamedOption[] = [
  { id: "natural",  label: "Natural" },
  { id: "thick",    label: "Thick" },
  { id: "thin",     label: "Thin" },
  { id: "arched",   label: "Arched" },
  { id: "flat",     label: "Flat" },
  { id: "angry",    label: "Furrowed" },
];

export const NOSE_STYLES: NamedOption[] = [
  { id: "soft",    label: "Soft" },
  { id: "button",  label: "Button" },
  { id: "pointed", label: "Pointed" },
  { id: "wide",    label: "Wide" },
  { id: "roman",   label: "Roman" },
];

export const MOUTH_STYLES: NamedOption[] = [
  { id: "smile",    label: "Smile" },
  { id: "grin",     label: "Grin" },
  { id: "neutral",  label: "Neutral" },
  { id: "smirk",    label: "Smirk" },
  { id: "open",     label: "Open" },
  { id: "frown",    label: "Serious" },
];

export const FACIAL_HAIR: NamedOption[] = [
  { id: "none",      label: "None" },
  { id: "stubble",   label: "Stubble" },
  { id: "mustache",  label: "Mustache" },
  { id: "goatee",    label: "Goatee" },
  { id: "shortbeard", label: "Short Beard" },
  { id: "fullbeard", label: "Full Beard" },
];

// ── Cosmetic catalog ─────────────────────────────────────────────────────────
const c = (
  id: string, name: string, description: string, category: CosmeticLayer,
  rarity: Rarity, goldCost: number, color: string, style: string,
  unlockMethod: UnlockMethod = "coins", requiredLevel = 1,
): CosmeticItem => ({ id, name, description, category, rarity, goldCost, color, style, unlockMethod, requiredLevel });

export const COSMETICS: CosmeticItem[] = [
  // ── Tops ──
  c("top-tee-white",   "Basic Tee",        "A clean everyday tee",            "top", "common", 0,   "#E5E7EB", "tee", "free"),
  c("top-tee-red",     "Warrior Red",      "Battle-ready fit",                "top", "uncommon", 20,  "#E74C3C", "tee"),
  c("top-tee-blue",    "Ocean Blue",       "Cool and calm focus",             "top", "uncommon", 20,  "#2980B9", "tee"),
  c("top-tee-green",   "Forest Green",     "One with nature",                 "top", "uncommon", 20,  "#27AE60", "tee"),
  c("top-tank-black",  "Gym Tank",         "Show those gains",                "top", "common", 25,  "#2C3E50", "tank"),
  c("top-hoodie-gray", "Street Hoodie",    "Hooded streetwear staple",        "top", "rare",   45,  "#475569", "hoodie"),
  c("top-hoodie-purple","Royal Hoodie",    "Born to lead",                    "top", "rare",   55,  "#8E44AD", "hoodie"),
  c("top-jacket-brown","Explorer Jacket",  "Rugged and ready",                "top", "rare",   60,  "#7A4A2B", "jacket"),
  c("top-long-teal",   "Champion Longsleeve","Elite status drip",             "top", "epic",   120, "#1ABC9C", "longsleeve"),
  c("top-armor-steel", "Knight Plate",     "Heavy battle-tested armor",       "top", "epic",   150, "#5D7A8C", "armor"),
  c("top-robe-arcane", "Arcane Robe",      "Woven for the disciplined mind",  "top", "epic",   170, "#6C4AB6", "robe"),
  c("top-armor-phoenix","Phoenix Armor",   "Flames that never burn out",      "top", "legendary",400,"#E25822", "armor", "level", 10),
  c("top-legend-fit",  "Legendary Fit",    "IRL Champions only",              "top", "legendary",300, "#F1C40F", "longsleeve"),

  // ── Bottoms ──
  c("bot-pants-blue",  "Blue Jeans",       "Everyday comfortable",            "bottom", "common", 0,   "#3B5998", "pants", "free"),
  c("bot-pants-black", "Black Slacks",     "Always classic",                  "bottom", "uncommon", 15,  "#2C3E50", "pants"),
  c("bot-joggers-gray","Joggers",          "Relaxed training fit",            "bottom", "uncommon", 20,  "#64748B", "joggers"),
  c("bot-shorts-red",  "Athletic Shorts",  "Built for movement",             "bottom", "common", 18,  "#C0392B", "shorts"),
  c("bot-cargo-green", "Cargo Pants",      "Always prepared",                 "bottom", "rare",   30,  "#3E5C3A", "cargo"),
  c("bot-pants-purple","Royal Trousers",   "Royalty in every step",           "bottom", "rare",   50,  "#8E44AD", "pants"),
  c("bot-armor-steel", "Plated Greaves",   "Forged leg armor",                "bottom", "epic",   90,  "#5D7A8C", "armorlegs"),
  c("bot-gold",        "Gold Threads",     "Pure champion status",            "bottom", "legendary",150, "#E8B423", "pants", "level", 8),

  // ── Footwear ──
  c("foot-sneak-white","Fresh Sneakers",   "Crisp everyday kicks",            "footwear", "common", 0,   "#F1F1F1", "sneakers", "free"),
  c("foot-sneak-red",  "Runner Reds",      "Fast and bold",                   "footwear", "uncommon", 20,  "#E74C3C", "sneakers"),
  c("foot-boots-brown","Trail Boots",      "Go anywhere",                     "footwear", "rare",   35,  "#5C3A21", "boots"),
  c("foot-hightop",    "High Tops",        "Court-ready style",               "footwear", "rare",   40,  "#2C3E50", "hightops"),
  c("foot-armor-steel","Steel Boots",      "Heavy armored footwear",          "footwear", "epic",   80,  "#5D7A8C", "armorboots"),
  c("foot-cosmic",     "Cosmic Kicks",     "Walk among the stars",            "footwear", "legendary",200, "#3B3F8C", "hightops", "level", 12),

  // ── Headwear ──
  c("head-cap-black",  "Ball Cap",         "Classic curved brim",             "headwear", "uncommon", 25,  "#2C3E50", "cap"),
  c("head-beanie-gray","Knit Beanie",      "Warm and casual",                 "headwear", "uncommon", 25,  "#64748B", "beanie"),
  c("head-bandana-red","Bandana",          "Tied and ready",                  "headwear", "rare",   35,  "#C0392B", "bandana"),
  c("head-hood-shadow","Shadow Hood",      "For the dedicated",               "headwear", "rare",   55,  "#2C3E50", "hood"),
  c("head-phones",     "Headphones",       "Locked into the grind",           "headwear", "rare",   50,  "#1F2937", "headphones"),
  c("head-helm-steel", "Steel Visor",      "Forged from tempered steel",      "headwear", "epic",   120, "#5D7A8C", "helmet"),
  c("head-crown",      "Champion Crown",   "Worn only by IRL Champions",      "headwear", "legendary",300, "#F1C40F", "crown", "level", 15),

  // ── Accessories (face / jewelry) ──
  c("acc-glasses",     "Classic Specs",    "Smart wire frames",               "accessory", "uncommon", 20,  "#3A3A3A", "glasses"),
  c("acc-shades",      "Cool Shades",      "Look effortlessly cool",          "accessory", "common", 30,  "#1C1C22", "shades"),
  c("acc-shades-gold", "Champion Shades",  "Reserved for champions",          "accessory", "legendary",250, "#E8B423", "shades", "level", 14),
  c("acc-earrings",    "Gold Hoops",       "Classic gold hoops",              "accessory", "rare",   45,  "#E8B423", "earrings"),
  c("acc-chain",       "Gold Chain",       "Heavy is the flex",               "accessory", "rare",   60,  "#E8B423", "chain"),
  c("acc-eyepatch",    "Eye Patch",        "Battle-tested look",              "accessory", "rare",   40,  "#1C1C22", "eyepatch"),
  c("acc-visor",       "Cyber Visor",      "From a digital future",           "accessory", "epic",   130, "#16B5C9", "visor"),

  // ── Masks ──
  c("mask-ninja",      "Ninja Wrap",       "Silent and focused",              "mask", "rare",   60,  "#2C3E50", "ninja"),
  c("mask-operative",  "Operative Mask",   "Tactical face cover",             "mask", "epic",   120, "#374151", "operative"),
  c("mask-mage",       "Arcane Veil",      "Mystery of the disciplined",      "mask", "epic",   140, "#6C4AB6", "mage"),
  c("mask-champion",   "Champion's Mask",  "Face of a legend",                "mask", "legendary",320, "#E8B423", "champion", "level", 18),

  // ── Back items ──
  c("back-cape-hero",  "Hero Cape",        "It billows with purpose",         "back", "rare",   45,  "#E74C3C", "cape"),
  c("back-cape-shadow","Shadow Cloak",     "From the realm of the dedicated", "back", "epic",   130, "#2C3E50", "cape"),
  c("back-pack",       "Adventure Pack",   "Carry your goals",                "back", "rare",   40,  "#5C3A21", "backpack"),
  c("back-wings",      "Spirit Wings",     "Rise above the grind",            "back", "legendary",350, "#9AD0EC", "wings", "level", 20),
  c("back-jetpack",    "Jetpack",          "Boosted ambition",                "back", "epic",   160, "#94A3B8", "jetpack"),

  // ── Effects ──
  c("fx-sparkle",      "Sparkle Aura",     "A little extra shine",            "effect", "rare",   50,  "#F1C40F", "sparkle"),
  c("fx-flames",       "Flame Aura",       "Burning motivation",              "effect", "epic",   150, "#E25822", "flames"),
  c("fx-electric",     "Electric Aura",    "Charged and ready",               "effect", "epic",   160, "#2D7FF9", "electric"),
  c("fx-shadow",       "Shadow Aura",      "Dark discipline",                 "effect", "legendary",300, "#6C4AB6", "shadow", "level", 16),

  // ── Emotes ──
  c("emote-wave",      "Wave",             "Friendly greeting",               "emote", "uncommon", 25,  "#3498DB", "wave"),
  c("emote-flex",      "Flex",             "Show off those gains",            "emote", "rare",   50,  "#E67E22", "flex"),
  c("emote-dance",     "Dance",            "Feel the rhythm",                 "emote", "rare",   80,  "#9B59B6", "dance"),
  c("emote-pushup",    "Push-Up",          "Drop and give me twenty",         "emote", "rare",   60,  "#27AE60", "pushup"),
  c("emote-celebrate", "Celebrate",        "Victory dance, you earned it",    "emote", "epic",   100, "#F1C40F", "celebrate"),
  c("emote-meditate",  "Meditate",         "Find your center",                "emote", "epic",   90,  "#1ABC9C", "meditate"),
  c("emote-highfive",  "High Five",        "Up high!",                        "emote", "rare",   55,  "#E84393", "highfive"),
  c("emote-victory",   "Victory",          "Champion's pose",                 "emote", "legendary",150, "#E74C3C", "victory", "level", 10),
];

export const COSMETICS_BY_ID: Record<string, CosmeticItem> =
  Object.fromEntries(COSMETICS.map((it) => [it.id, it]));

/**
 * Maps legacy V1 cosmetic IDs to their nearest V2 catalog equivalent so existing
 * users keep a recognizable outfit. Weapons have no V2 slot and are intentionally
 * dropped. Any unmapped legacy ID simply resolves to nothing (a clothed default).
 */
export const LEGACY_EQUIP_MAP: Record<string, string> = {
  // Helmets → headwear
  "h-iron": "head-helm-steel", "h-steel": "head-helm-steel",
  "h-arcane": "head-hood-shadow", "h-crown": "head-crown",
  // Armor → top
  "a-vest": "top-tank-black", "a-knight": "top-armor-steel",
  "a-crystal": "top-armor-steel", "a-phoenix": "top-armor-phoenix",
  // Capes → back
  "c-cloak": "back-cape-shadow", "c-hero": "back-cape-hero",
  "c-shadow": "back-cape-shadow", "c-cosmic": "back-wings",
  // Shirts → top
  "s-red": "top-tee-red", "s-blue": "top-tee-blue", "s-green": "top-tee-green",
  "s-purple": "top-hoodie-purple", "s-black": "top-tank-black",
  "s-orange": "top-tee-red", "s-teal": "top-long-teal", "s-legend": "top-legend-fit",
  // Pants → bottom
  "p-black": "bot-pants-black", "p-blue": "bot-pants-blue", "p-green": "bot-cargo-green",
  "p-purple": "bot-pants-purple", "p-red": "bot-shorts-red", "p-gold": "bot-gold",
  // Face (glasses/goggles/earrings) → accessory
  "fa-glasses-basic": "acc-glasses", "fa-glasses-blue": "acc-glasses",
  "fa-ear-ruby": "acc-earrings", "fa-goggles-orange": "acc-visor",
  "fa-goggles-blue": "acc-visor",
  // Accessories → accessory (nearest jewelry)
  "ac-band": "acc-chain", "ac-charm": "acc-chain",
  "ac-dragon": "acc-chain", "ac-ring": "acc-chain",
};

/** Resolves a stored equip ID (V2 or legacy) to a V2 catalog item, if any. */
export function resolveCosmetic(id?: string | null): CosmeticItem | undefined {
  if (!id) return undefined;
  return COSMETICS_BY_ID[id] || COSMETICS_BY_ID[LEGACY_EQUIP_MAP[id] || ""];
}

// ── Ownership / unlock rules (shared by client UI and server) ───────────────
/** True if the user has access to this item (free, purchased, or level-unlocked). */
export function isItemUnlocked(
  item: CosmeticItem,
  ownedIds: string[],
  userLevel: number,
): boolean {
  if (item.unlockMethod === "free") return true;
  if (ownedIds.includes(item.id)) return true;
  if (item.unlockMethod === "level" && userLevel >= item.requiredLevel) return true;
  return false;
}

/** True if this item can be bought with coins (free/level items are not for sale). */
export function isItemPurchasable(item: CosmeticItem): boolean {
  return item.unlockMethod === "coins";
}

/** The equipped* config keys, in render order. */
export const EQUIP_SLOTS = [
  "equippedTop", "equippedBottom", "equippedFootwear", "equippedHeadwear",
  "equippedAccessory", "equippedMask", "equippedBack", "equippedEffect", "equippedEmote",
] as const;

/** Base (non-equip) body fields the builder may edit. */
export const EDITABLE_BODY_KEYS = [
  "avatarName", "bodyType", "height", "skinTone", "hairStyle", "hairColor",
  "eyeColor", "eyeStyle", "eyebrowStyle", "noseStyle", "mouthStyle", "facialHair",
] as const;

/** All config keys the client may write (base body + V2 equip slots). Excludes legacy columns. */
export const EDITABLE_CONFIG_KEYS = [
  ...EDITABLE_BODY_KEYS,
  ...EQUIP_SLOTS,
] as const;

/** Maps each equip slot to the cosmetic layer it accepts. */
export const SLOT_TO_LAYER: Record<(typeof EQUIP_SLOTS)[number], CosmeticLayer> = {
  equippedTop: "top",
  equippedBottom: "bottom",
  equippedFootwear: "footwear",
  equippedHeadwear: "headwear",
  equippedAccessory: "accessory",
  equippedMask: "mask",
  equippedBack: "back",
  equippedEffect: "effect",
  equippedEmote: "emote",
};

/** True if the item belongs in the given equip slot (category/slot consistency). */
export function isItemValidForSlot(
  item: CosmeticItem,
  slot: (typeof EQUIP_SLOTS)[number],
): boolean {
  return item.category === SLOT_TO_LAYER[slot];
}

// ── Resolved appearance (what the renderer consumes) ─────────────────────────
export interface LayerItem {
  style: string;
  color: string;
}

export interface AvatarAppearance {
  bodyType: BodyType;
  height: Height;
  skinTone: string;
  hairStyle: string;
  hairColor: string;
  eyeColor: string;
  eyeStyle: string;
  eyebrowStyle: string;
  noseStyle: string;
  mouthStyle: string;
  facialHair: string;
  top: LayerItem | null;
  bottom: LayerItem | null;
  footwear: LayerItem | null;
  headwear: LayerItem | null;
  accessory: LayerItem | null;
  mask: LayerItem | null;
  back: LayerItem | null;
  effect: LayerItem | null;
  emote: string | null;
}

export interface AvatarConfigLike {
  bodyType?: string | null;
  height?: string | null;
  skinTone?: string | null;
  hairStyle?: string | null;
  hairColor?: string | null;
  eyeColor?: string | null;
  eyeStyle?: string | null;
  eyebrowStyle?: string | null;
  noseStyle?: string | null;
  mouthStyle?: string | null;
  facialHair?: string | null;
  equippedTop?: string | null;
  equippedBottom?: string | null;
  equippedFootwear?: string | null;
  equippedHeadwear?: string | null;
  equippedAccessory?: string | null;
  equippedMask?: string | null;
  equippedBack?: string | null;
  equippedEffect?: string | null;
  equippedEmote?: string | null;
  // Legacy V1 fields (no longer written; mapped to V2 layers for back-compat).
  equippedHelmet?: string | null;
  equippedArmor?: string | null;
  equippedWeapon?: string | null;
  equippedCape?: string | null;
  equippedShirt?: string | null;
  equippedPants?: string | null;
  equippedFace?: string | null;
}

export const DEFAULT_APPEARANCE: AvatarAppearance = {
  bodyType: "average",
  height: "medium",
  skinTone: "tone-08",
  hairStyle: "short",
  hairColor: "brown",
  eyeColor: "brown",
  eyeStyle: "round",
  eyebrowStyle: "natural",
  noseStyle: "soft",
  mouthStyle: "smile",
  facialHair: "none",
  top: { style: "tee", color: "#E5E7EB" },
  bottom: { style: "pants", color: "#3B5998" },
  footwear: { style: "sneakers", color: "#F1F1F1" },
  headwear: null,
  accessory: null,
  mask: null,
  back: null,
  effect: null,
  emote: null,
};

function asLayer(id?: string | null): LayerItem | null {
  const it = resolveCosmetic(id);
  return it ? { style: it.style, color: it.color } : null;
}

export function resolveAppearance(config?: AvatarConfigLike | null): AvatarAppearance {
  if (!config) return DEFAULT_APPEARANCE;
  return {
    bodyType: (config.bodyType as BodyType) || "average",
    height: (config.height as Height) || "medium",
    skinTone: config.skinTone || "tone-08",
    hairStyle: config.hairStyle || "short",
    hairColor: config.hairColor || "brown",
    eyeColor: config.eyeColor || "brown",
    eyeStyle: config.eyeStyle || "round",
    eyebrowStyle: config.eyebrowStyle || "natural",
    noseStyle: config.noseStyle || "soft",
    mouthStyle: config.mouthStyle || "smile",
    facialHair: config.facialHair || "none",
    // Tops/bottoms/footwear fall back to a clothed default so avatars are never empty.
    // Legacy V1 fields (shirt/pants/armor/helmet/cape/face) are mapped in as fallbacks.
    top: asLayer(config.equippedTop) || asLayer(config.equippedShirt) || asLayer(config.equippedArmor) || DEFAULT_APPEARANCE.top,
    bottom: asLayer(config.equippedBottom) || asLayer(config.equippedPants) || DEFAULT_APPEARANCE.bottom,
    footwear: asLayer(config.equippedFootwear) || DEFAULT_APPEARANCE.footwear,
    headwear: asLayer(config.equippedHeadwear) || asLayer(config.equippedHelmet),
    accessory: asLayer(config.equippedAccessory) || asLayer(config.equippedFace),
    mask: asLayer(config.equippedMask),
    back: asLayer(config.equippedBack) || asLayer(config.equippedCape),
    effect: asLayer(config.equippedEffect),
    emote: resolveCosmetic(config.equippedEmote)?.style || null,
  };
}

// ── Color helpers (shared so renderer + UI agree) ────────────────────────────
export function hexOf(options: ColorOption[], id: string, fallback: string): string {
  return options.find((o) => o.id === id)?.hex || (id.startsWith("#") ? id : fallback);
}

export function skinHex(id: string): string {
  return hexOf(SKIN_TONES, id, "#CF9259");
}
export function hairHex(id: string): string {
  return hexOf(HAIR_COLORS, id, "#5C3A21");
}
export function eyeHex(id: string): string {
  return hexOf(EYE_COLORS, id, "#5C3A21");
}
