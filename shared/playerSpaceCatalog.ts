import type { WidgetLayoutItem } from "./schema";

// ── Player Space Catalog ─────────────────────────────────────────────────────
// Source of truth shared between client and server. Backgrounds, themes and
// decorations are unlocked purely by reaching a required level (no purchase),
// keeping this system self-contained from the avatar shop.

export type Rarity = "common" | "uncommon" | "rare" | "epic" | "legendary";

export const RARITY_META: Record<Rarity, { label: string; color: string }> = {
  common:    { label: "Common",    color: "210 8% 60%" },
  uncommon:  { label: "Uncommon",  color: "142 60% 45%" },
  rare:      { label: "Rare",      color: "210 90% 55%" },
  epic:      { label: "Epic",      color: "275 75% 60%" },
  legendary: { label: "Legendary", color: "38 95% 55%" },
};

// ── Backgrounds ──────────────────────────────────────────────────────────────

export interface BackgroundDef {
  id: string;
  name: string;
  description: string;
  requiredLevel: number;
  rarity: Rarity;
  animated: boolean;
}

export const BACKGROUNDS: BackgroundDef[] = [
  { id: "gamer-bedroom",  name: "Gamer Bedroom",  description: "Cozy RGB-lit battlestation.",        requiredLevel: 1,  rarity: "common",    animated: true  },
  { id: "retro-pixel",    name: "Retro Pixel Room", description: "8-bit nostalgia in pixel form.",    requiredLevel: 1,  rarity: "common",    animated: false },
  { id: "forest-temple",  name: "Forest Temple",  description: "Ancient ruins wrapped in green.",     requiredLevel: 2,  rarity: "common",    animated: true  },
  { id: "beach-resort",   name: "Beach Resort",   description: "Sun, surf and endless horizon.",      requiredLevel: 3,  rarity: "uncommon",  animated: true  },
  { id: "neon-arcade",    name: "Neon Arcade",    description: "Glowing cabinets and chiptune vibes.", requiredLevel: 5,  rarity: "uncommon",  animated: true  },
  { id: "mountain-cabin", name: "Mountain Cabin", description: "Snowy peaks and a warm hearth.",      requiredLevel: 6,  rarity: "uncommon",  animated: true  },
  { id: "cyberpunk-city", name: "Cyberpunk City", description: "Rain-slick neon megacity skyline.",   requiredLevel: 8,  rarity: "rare",      animated: true  },
  { id: "samurai-garden", name: "Samurai Garden", description: "Falling petals over a still pond.",   requiredLevel: 10, rarity: "rare",      animated: true  },
  { id: "space-station",  name: "Space Station",  description: "Orbital deck above a distant planet.", requiredLevel: 12, rarity: "epic",      animated: true  },
  { id: "fantasy-castle", name: "Fantasy Castle", description: "Towers above a moonlit kingdom.",     requiredLevel: 15, rarity: "epic",      animated: true  },
  { id: "dragon-lair",    name: "Dragon's Lair",  description: "Molten gold and smoldering embers.",   requiredLevel: 20, rarity: "legendary", animated: true  },
];

// ── Themes ───────────────────────────────────────────────────────────────────
// Colors are stored as "H S% L%" (no hsl() wrapper) so they slot directly into
// CSS custom properties. `primary` of null means "use the app default".

export interface ThemeDef {
  id: string;
  name: string;
  description: string;
  requiredLevel: number;
  rarity: Rarity;
  primary: string | null;
  accent: string | null;
  glow: string | null;
}

export const THEMES: ThemeDef[] = [
  { id: "default",   name: "Signature",  description: "The classic Level Up teal.",     requiredLevel: 1,  rarity: "common",    primary: null,            accent: null,             glow: "180 75% 55%" },
  { id: "cyber",     name: "Cyber",      description: "Electric yellow circuitry.",     requiredLevel: 1,  rarity: "common",    primary: "57 100% 50%",   accent: "180 100% 45%",   glow: "57 100% 60%" },
  { id: "nature",    name: "Nature",     description: "Living forest greens.",          requiredLevel: 2,  rarity: "common",    primary: "142 70% 40%",   accent: "90 50% 45%",     glow: "142 80% 55%" },
  { id: "arcade",    name: "Arcade",     description: "Synthwave pink and purple.",     requiredLevel: 4,  rarity: "uncommon",  primary: "320 90% 55%",   accent: "270 90% 60%",    glow: "320 100% 65%" },
  { id: "scifi",     name: "Sci-Fi",     description: "Cool holographic blues.",        requiredLevel: 6,  rarity: "uncommon",  primary: "200 90% 50%",   accent: "190 95% 55%",    glow: "195 100% 60%" },
  { id: "ninja",     name: "Ninja",      description: "Shadow black and blood red.",    requiredLevel: 8,  rarity: "rare",      primary: "0 75% 45%",     accent: "0 0% 35%",       glow: "0 90% 55%" },
  { id: "fantasy",   name: "Fantasy",    description: "Arcane violet enchantment.",     requiredLevel: 10, rarity: "rare",      primary: "270 70% 55%",   accent: "300 60% 55%",    glow: "275 90% 65%" },
  { id: "pirate",    name: "Pirate",     description: "Gold doubloons and sea teal.",   requiredLevel: 12, rarity: "epic",      primary: "45 90% 50%",    accent: "175 60% 40%",    glow: "45 100% 60%" },
  { id: "superhero", name: "Superhero",  description: "Bold blue and crimson cape.",    requiredLevel: 14, rarity: "epic",      primary: "220 85% 55%",   accent: "0 80% 55%",      glow: "220 100% 65%" },
  { id: "dragon",    name: "Dragonfire", description: "Molten orange and ember red.",   requiredLevel: 18, rarity: "legendary", primary: "20 90% 50%",    accent: "0 85% 50%",      glow: "25 100% 60%" },
];

// ── Decorations ──────────────────────────────────────────────────────────────

export interface DecorationDef {
  id: string;
  name: string;
  description: string;
  requiredLevel: number;
  rarity: Rarity;
}

export const DECORATIONS: DecorationDef[] = [
  { id: "plant",           name: "Potted Plant",     description: "A leafy companion.",            requiredLevel: 1,  rarity: "common"    },
  { id: "neon-sign",       name: "Neon Sign",        description: "Glowing 'LEVEL UP' sign.",      requiredLevel: 2,  rarity: "common"    },
  { id: "trophy-shelf",    name: "Trophy Shelf",     description: "Show off your victories.",      requiredLevel: 3,  rarity: "uncommon"  },
  { id: "bookshelf",       name: "Bookshelf",        description: "Knowledge stacked high.",       requiredLevel: 4,  rarity: "uncommon"  },
  { id: "gaming-chair",    name: "Gaming Chair",     description: "Ergonomic battle throne.",      requiredLevel: 5,  rarity: "uncommon"  },
  { id: "arcade-cabinet",  name: "Arcade Cabinet",   description: "Classic coin-op machine.",      requiredLevel: 6,  rarity: "rare"      },
  { id: "computer-setup",  name: "Computer Setup",   description: "Dual-monitor command center.",  requiredLevel: 7,  rarity: "rare"      },
  { id: "aquarium",        name: "Aquarium",         description: "Calming bubbling fish tank.",   requiredLevel: 8,  rarity: "rare"      },
  { id: "workout-bench",   name: "Workout Bench",    description: "Gains, IRL.",                   requiredLevel: 10, rarity: "epic"      },
  { id: "achievement-wall",name: "Achievement Wall", description: "Framed milestones.",            requiredLevel: 12, rarity: "epic"      },
  { id: "pet-house",       name: "Pet House",        description: "Home for a future companion.",  requiredLevel: 14, rarity: "legendary" },
];

// ── Widgets ──────────────────────────────────────────────────────────────────

export interface WidgetDef {
  id: string;
  name: string;
  icon: string; // lucide icon name, resolved on the client
  description: string;
  defaultSize: { w: number; h: number; minW: number; minH: number };
}

// The avatar is rendered as a permanent hero banner at the top of the space
// (not a draggable widget), so it is intentionally absent from this catalog.
// Widgets are full-width horizontal panels: content lays out across the width
// so it fits inside the box without scrolling. They stack vertically.
export const WIDGETS: WidgetDef[] = [
  { id: "quests",       name: "Quests",       icon: "Target",     description: "Today's habits and quests.",      defaultSize: { w: 12, h: 8, minW: 6, minH: 6 } },
  { id: "stats",        name: "Stats",        icon: "BarChart3",  description: "Streak, XP and completions.",     defaultSize: { w: 12, h: 7, minW: 6, minH: 6 } },
  { id: "mood",         name: "Mood",         icon: "Smile",      description: "Log and track your mood.",        defaultSize: { w: 12, h: 7, minW: 6, minH: 6 } },
  { id: "achievements", name: "Achievements", icon: "Trophy",     description: "Badges and milestones.",          defaultSize: { w: 12, h: 6, minW: 6, minH: 5 } },
  { id: "schedule",     name: "Schedule",     icon: "Clock",      description: "Time-block focus sessions.",      defaultSize: { w: 12, h: 8, minW: 6, minH: 6 } },
  { id: "reflection",   name: "Reflection",   icon: "BookOpen",   description: "Daily journal entries.",          defaultSize: { w: 12, h: 7, minW: 6, minH: 6 } },
  { id: "coach",        name: "AI Coach",     icon: "Sparkles",   description: "Personalized encouragement.",     defaultSize: { w: 12, h: 8, minW: 6, minH: 6 } },
  { id: "gaming",       name: "Gaming Hours", icon: "Gamepad2",   description: "Track play time and breaks.",     defaultSize: { w: 12, h: 9, minW: 6, minH: 7 } },
  { id: "movement",     name: "Move Alarms",  icon: "Footprints", description: "Reminders to get up and move.",   defaultSize: { w: 12, h: 8, minW: 6, minH: 6 } },
  { id: "peace",        name: "Peace of Mind",icon: "Wind",       description: "Calming tips and breathing.",     defaultSize: { w: 12, h: 9, minW: 6, minH: 7 } },
  { id: "workout",      name: "Workout",      icon: "Dumbbell",   description: "Routines and body tips.",         defaultSize: { w: 12, h: 9, minW: 6, minH: 7 } },
];

export const WIDGET_IDS = WIDGETS.map((w) => w.id);

// ── Default layouts ──────────────────────────────────────────────────────────

export const DEFAULT_LAYOUTS: Record<string, WidgetLayoutItem[]> = {
  Default: [
    { i: "quests",       x: 0, y: 0,  w: 12, h: 8, minW: 6, minH: 6 },
    { i: "stats",        x: 0, y: 8,  w: 12, h: 7, minW: 6, minH: 6 },
    { i: "mood",         x: 0, y: 15, w: 12, h: 7, minW: 6, minH: 6 },
    { i: "achievements", x: 0, y: 22, w: 12, h: 6, minW: 6, minH: 5 },
    { i: "coach",        x: 0, y: 28, w: 12, h: 8, minW: 6, minH: 6 },
    { i: "gaming",       x: 0, y: 36, w: 12, h: 9, minW: 6, minH: 7 },
    { i: "movement",     x: 0, y: 45, w: 12, h: 8, minW: 6, minH: 6 },
    { i: "peace",        x: 0, y: 53, w: 12, h: 9, minW: 6, minH: 7 },
    { i: "workout",      x: 0, y: 62, w: 12, h: 9, minW: 6, minH: 7 },
    { i: "schedule",     x: 0, y: 71, w: 12, h: 8, minW: 6, minH: 6 },
    { i: "reflection",   x: 0, y: 79, w: 12, h: 7, minW: 6, minH: 6 },
  ],
  Minimal: [
    { i: "quests", x: 0, y: 0, w: 12, h: 8, minW: 6, minH: 6 },
    { i: "stats",  x: 0, y: 8, w: 12, h: 7, minW: 6, minH: 6 },
  ],
};

// ── Lookups + helpers ────────────────────────────────────────────────────────

export const BACKGROUNDS_BY_ID = Object.fromEntries(BACKGROUNDS.map((b) => [b.id, b]));
export const THEMES_BY_ID = Object.fromEntries(THEMES.map((t) => [t.id, t]));
export const DECORATIONS_BY_ID = Object.fromEntries(DECORATIONS.map((d) => [d.id, d]));
export const WIDGETS_BY_ID = Object.fromEntries(WIDGETS.map((w) => [w.id, w]));

export function isUnlocked(requiredLevel: number, userLevel: number): boolean {
  return userLevel >= requiredLevel;
}

// "H S% L%" e.g. "180 75% 35%" — used to validate custom colors server-side.
export const HSL_TRIPLET_RE = /^\d{1,3}(\.\d+)?\s+\d{1,3}(\.\d+)?%\s+\d{1,3}(\.\d+)?%$/;

export function isValidHslTriplet(value: unknown): value is string {
  return typeof value === "string" && HSL_TRIPLET_RE.test(value.trim());
}

export function defaultPlayerSpace() {
  return {
    background: "gamer-bedroom",
    theme: "default",
    primaryColor: null as string | null,
    accentColor: null as string | null,
    glowColor: null as string | null,
    activeLayout: "Default",
    layouts: { Default: DEFAULT_LAYOUTS.Default } as Record<string, WidgetLayoutItem[]>,
    decorations: [] as import("./schema").DecorationItem[],
    likes: 0,
  };
}
