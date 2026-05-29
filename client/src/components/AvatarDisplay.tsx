import { memo } from "react";

export interface AvatarAppearance {
  skinTone?: "light" | "tan" | "medium" | "brown" | "dark";
  hairStyle?: "short" | "medium" | "long" | "buzz" | "mohawk" | "bun";
  hairColor?: "black" | "brown" | "blonde" | "red" | "blue" | "green" | "white" | "purple";
  eyeColor?: "brown" | "blue" | "green" | "hazel" | "amber" | "gray";
  helmetColor?: string | null;
  armorColor?: string | null;
  weaponColor?: string | null;
  capeColor?: string | null;
  accessoryColor?: string | null;
  shirtColor?: string | null;
  pantsColor?: string | null;
  faceType?: "glasses" | "shades" | "earrings" | "goggles" | null;
  faceColor?: string | null;
  emote?: string | null;
}

interface AvatarDisplayProps {
  appearance?: AvatarAppearance;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

const SKIN: Record<string, { base: string; shadow: string; dark: string; shoe: string }> = {
  light:  { base: "#FDBF8B", shadow: "#E8A870", dark: "#C9855A", shoe: "#9B7040" },
  tan:    { base: "#DEB887", shadow: "#C19A65", dark: "#966640", shoe: "#6E4428" },
  medium: { base: "#C68642", shadow: "#A06828", dark: "#7A4E18", shoe: "#5A3410" },
  brown:  { base: "#8D5524", shadow: "#6E3E14", dark: "#4E2A08", shoe: "#321A04" },
  dark:   { base: "#4B2C0B", shadow: "#3A1F06", dark: "#271200", shoe: "#1A0900" },
};

const HAIR_C: Record<string, string> = {
  black: "#1A1A2E", brown: "#6B3A2A", blonde: "#E8D44D",
  red: "#C0392B", blue: "#2980B9", green: "#27AE60",
  white: "#ECF0F1", purple: "#8E44AD",
};

const EYE_C: Record<string, string> = {
  brown: "#6B3A2A", blue: "#2980B9", green: "#27AE60",
  hazel: "#8B6914", amber: "#D4AC0D", gray: "#7F8C8D",
};

function darken(hex: string, amt = 40): string {
  if (!hex || !hex.startsWith("#")) return hex;
  const r = Math.max(0, parseInt(hex.slice(1, 3), 16) - amt);
  const g = Math.max(0, parseInt(hex.slice(3, 5), 16) - amt);
  const b = Math.max(0, parseInt(hex.slice(5, 7), 16) - amt);
  return `rgb(${r},${g},${b})`;
}

const SIZES = { sm: 70, md: 100, lg: 150, xl: 220 };

export default memo(function AvatarDisplay({
  appearance = {},
  size = "md",
  className = "",
}: AvatarDisplayProps) {
  const {
    skinTone = "medium",
    hairStyle = "short",
    hairColor = "brown",
    eyeColor  = "brown",
    helmetColor,
    armorColor,
    weaponColor,
    capeColor,
    accessoryColor,
    shirtColor,
    pantsColor,
    faceType,
    faceColor,
    emote,
  } = appearance;

  const skin   = SKIN[skinTone]    ?? SKIN.medium;
  const hair   = HAIR_C[hairColor] ?? HAIR_C.brown;
  const eye    = EYE_C[eyeColor]   ?? EYE_C.brown;
  const body   = armorColor ?? shirtColor ?? "#3D4F6A";
  const legCol = pantsColor ?? "#1E293B";
  const px     = SIZES[size] ?? 100;
  const fColor = faceColor ?? "#888888";
  const hairCap = "M 28 68 A 32 32 0 0 1 92 68 Q 78 28 60 26 Q 42 28 28 68 Z";

  function renderHair() {
    switch (hairStyle) {
      case "buzz":
        return <path d="M 38 46 A 32 32 0 0 1 82 46 Q 60 30 38 46 Z" fill={hair} />;
      case "mohawk":
        return (
          <>
            <rect x="56" y="6" width="8" height="46" rx="4" fill={hair} />
            <path d="M 28 68 A 32 32 0 0 1 92 68 Q 78 50 60 48 Q 42 50 28 68 Z" fill={hair} />
          </>
        );
      case "bun":
        return (
          <>
            <circle cx="60" cy="28" r="18" fill={hair} />
            <rect x="52" y="26" width="16" height="22" rx="8" fill={hair} />
            <path d="M 28 68 A 32 32 0 0 1 92 68 Q 78 50 60 48 Q 42 50 28 68 Z" fill={hair} />
          </>
        );
      case "long":
        return (
          <>
            <path d={hairCap} fill={hair} />
            <path d="M 28 68 L 20 82 Q 18 112 18 132 Q 22 150 32 148 L 30 110 L 26 82 Z" fill={hair} />
            <path d="M 92 68 L 100 82 Q 102 112 102 132 Q 98 150 88 148 L 90 110 L 94 82 Z" fill={hair} />
          </>
        );
      case "medium":
        return (
          <>
            <path d={hairCap} fill={hair} />
            <path d="M 28 68 L 24 82 L 24 100 Q 26 110 32 108 L 30 82 Z" fill={hair} />
            <path d="M 92 68 L 96 82 L 96 100 Q 94 110 88 108 L 90 82 Z" fill={hair} />
          </>
        );
      default:
        return <path d={hairCap} fill={hair} />;
    }
  }

  function renderFaceAccessory() {
    if (!faceType) return null;
    switch (faceType) {
      case "glasses":
        return (
          <>
            <rect x="37" y="56" width="21" height="16" rx="4" fill="none" stroke={fColor} strokeWidth="2.5" />
            <rect x="62" y="56" width="21" height="16" rx="4" fill="none" stroke={fColor} strokeWidth="2.5" />
            <line x1="58" y1="64" x2="62" y2="64" stroke={fColor} strokeWidth="2" />
            <line x1="37" y1="64" x2="26" y2="62" stroke={fColor} strokeWidth="1.8" strokeLinecap="round" />
            <line x1="83" y1="64" x2="94" y2="62" stroke={fColor} strokeWidth="1.8" strokeLinecap="round" />
          </>
        );
      case "shades":
        return (
          <>
            <rect x="34" y="55" width="24" height="15" rx="5" fill={fColor} opacity={0.92} />
            <rect x="62" y="55" width="24" height="15" rx="5" fill={fColor} opacity={0.92} />
            <rect x="58" y="59" width="4" height="5" rx="2" fill={darken(fColor, 10)} />
            <rect x="36" y="57" width="9" height="4" rx="2" fill="rgba(255,255,255,0.22)" />
            <rect x="64" y="57" width="9" height="4" rx="2" fill="rgba(255,255,255,0.22)" />
            <line x1="34" y1="62" x2="26" y2="61" stroke={fColor} strokeWidth="2" strokeLinecap="round" />
            <line x1="86" y1="62" x2="94" y2="61" stroke={fColor} strokeWidth="2" strokeLinecap="round" />
          </>
        );
      case "earrings":
        return (
          <>
            <circle cx="27" cy="74" r="3" fill={fColor} />
            <circle cx="27" cy="83" r="5" fill={fColor} />
            <circle cx="93" cy="74" r="3" fill={fColor} />
            <circle cx="93" cy="83" r="5" fill={fColor} />
          </>
        );
      case "goggles":
        return (
          <>
            <path d="M 90 65 Q 99 70 95 79" stroke={darken(fColor, 20)} strokeWidth="4" fill="none" strokeLinecap="round" />
            <path d="M 30 65 Q 21 70 25 79" stroke={darken(fColor, 20)} strokeWidth="4" fill="none" strokeLinecap="round" />
            <ellipse cx="45" cy="65" rx="14" ry="11" fill={fColor} opacity={0.88} />
            <ellipse cx="75" cy="65" rx="14" ry="11" fill={fColor} opacity={0.88} />
            <rect x="59" y="62" width="2" height="6" rx="1" fill={darken(fColor, 20)} />
            <ellipse cx="41" cy="60" rx="6" ry="4" fill="rgba(255,255,255,0.22)" />
            <ellipse cx="71" cy="60" rx="6" ry="4" fill="rgba(255,255,255,0.22)" />
          </>
        );
      default:
        return null;
    }
  }

  const emoteClass = emote ? `emote-${emote}` : "";

  return (
    <div className={emoteClass} style={{ display: "inline-block", lineHeight: 0 }}>
      <svg
        viewBox="0 0 120 200"
        width={px}
        height={Math.round(px * (200 / 120))}
        className={className}
        style={{ overflow: "visible" }}
      >
        {/* Cape — behind everything */}
        {capeColor && (
          <>
            <path d="M 32 104 Q 4 130 6 168 Q 14 180 26 168 L 28 136 Z" fill={capeColor} opacity={0.88} />
            <path d="M 88 104 Q 116 130 114 168 Q 106 180 94 168 L 92 136 Z" fill={capeColor} opacity={0.88} />
          </>
        )}

        {/* Legs */}
        <rect x="34" y="152" width="22" height="37" rx="7" fill={legCol} />
        <rect x="64" y="152" width="22" height="37" rx="7" fill={legCol} />
        {/* Shoes */}
        <ellipse cx="45" cy="190" rx="15" ry="7" fill={skin.shoe} />
        <ellipse cx="75" cy="190" rx="15" ry="7" fill={skin.shoe} />

        {/* Body */}
        <rect x="30" y="100" width="60" height="56" rx="10" fill={body} />
        {armorColor && (
          <rect x="36" y="106" width="48" height="14" rx="7" fill="rgba(255,255,255,0.14)" />
        )}

        {/* Arms */}
        <rect x="10" y="104" width="22" height="44" rx="9" fill={body} />
        <rect x="88" y="104" width="22" height="44" rx="9" fill={body} />

        {/* Hands */}
        <circle cx="21" cy="150" r="9" fill={skin.base} />
        <circle cx="99" cy="150" r="9" fill={skin.base} />

        {/* Weapon */}
        {weaponColor && (
          <>
            <rect x="108" y="92" width="6" height="58" rx="3" fill={weaponColor} />
            <rect x="102" y="136" width="18" height="5" rx="2.5" fill={darken(weaponColor)} />
            <circle cx="111" cy="92" r="6" fill={darken(weaponColor)} />
          </>
        )}

        {/* Neck */}
        <rect x="50" y="94" width="20" height="12" rx="5" fill={skin.base} />

        {/* Head */}
        <circle cx="60" cy="68" r="32" fill={skin.base} />

        {/* Hair */}
        {renderHair()}

        {/* Eyes */}
        <ellipse cx="48" cy="65" rx="7.5" ry="8.5" fill="white" />
        <ellipse cx="72" cy="65" rx="7.5" ry="8.5" fill="white" />
        <circle cx="48" cy="66" r="4.8" fill={eye} />
        <circle cx="72" cy="66" r="4.8" fill={eye} />
        <circle cx="49" cy="66" r="2.4" fill="#111" />
        <circle cx="73" cy="66" r="2.4" fill="#111" />
        <circle cx="47" cy="63" r="1.6" fill="rgba(255,255,255,0.9)" />
        <circle cx="71" cy="63" r="1.6" fill="rgba(255,255,255,0.9)" />

        {/* Nose + Smile */}
        <ellipse cx="60" cy="74" rx="3" ry="2" fill={skin.shadow} />
        <path d="M 51 81 Q 60 89 69 81" stroke={skin.dark} strokeWidth="2.5" fill="none" strokeLinecap="round" />

        {/* Face accessories — rendered over eyes, under helmet */}
        {renderFaceAccessory()}

        {/* Helmet */}
        {helmetColor && (
          <>
            <path d="M 28 68 A 32 32 0 0 1 92 68 Q 82 36 60 34 Q 38 36 28 68 Z" fill={helmetColor} />
            <rect x="26" y="67" width="68" height="8" rx="4" fill={darken(helmetColor, 30)} />
            <rect x="32" y="72" width="56" height="3" rx="1.5" fill="rgba(0,0,0,0.22)" />
          </>
        )}

        {/* Accessory badge */}
        {accessoryColor && (
          <>
            <circle cx="104" cy="32" r="15" fill={accessoryColor} />
            <line x1="100" y1="28" x2="108" y2="36" stroke="rgba(255,255,255,0.85)" strokeWidth="2" strokeLinecap="round" />
            <line x1="108" y1="28" x2="100" y2="36" stroke="rgba(255,255,255,0.85)" strokeWidth="2" strokeLinecap="round" />
            <line x1="104" y1="23" x2="104" y2="41" stroke="rgba(255,255,255,0.85)" strokeWidth="2" strokeLinecap="round" />
            <line x1="96"  y1="32" x2="112" y2="32" stroke="rgba(255,255,255,0.85)" strokeWidth="2" strokeLinecap="round" />
          </>
        )}
      </svg>
    </div>
  );
});
