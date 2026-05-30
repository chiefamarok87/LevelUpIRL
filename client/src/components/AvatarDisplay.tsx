import { memo } from "react";
import {
  resolveAppearance,
  skinHex,
  hairHex,
  eyeHex,
  type AvatarAppearance,
  type AvatarConfigLike,
} from "@shared/avatarCatalog";

export type { AvatarAppearance } from "@shared/avatarCatalog";

interface AvatarDisplayProps {
  appearance?: AvatarConfigLike | AvatarAppearance;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

const SIZES = { sm: 84, md: 122, lg: 184, xl: 270 };
const VB_W = 200;
const VB_H = 340;

const BODY: Record<string, { sh: number; ch: number; wa: number; hip: number; arm: number; leg: number }> = {
  slim:     { sh: 30, ch: 27, wa: 21, hip: 25, arm: 11, leg: 15 },
  average:  { sh: 36, ch: 33, wa: 27, hip: 31, arm: 13, leg: 17 },
  athletic: { sh: 43, ch: 37, wa: 26, hip: 31, arm: 15, leg: 18 },
  muscular: { sh: 49, ch: 43, wa: 33, hip: 35, arm: 18, leg: 20 },
  heavyset: { sh: 40, ch: 45, wa: 45, hip: 47, arm: 16, leg: 21 },
};
const LEG_LEN: Record<string, number> = { short: 72, medium: 88, tall: 104 };

function clamp(n: number) { return Math.max(0, Math.min(255, Math.round(n))); }
function shade(hex: string, amt: number): string {
  if (!hex || !hex.startsWith("#") || hex.length < 7) return hex;
  const r = clamp(parseInt(hex.slice(1, 3), 16) + amt);
  const g = clamp(parseInt(hex.slice(3, 5), 16) + amt);
  const b = clamp(parseInt(hex.slice(5, 7), 16) + amt);
  return `#${[r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("")}`;
}

// Detect whether we were handed a raw config (with equipped* fields) or an already
// resolved appearance, and normalize to AvatarAppearance.
function normalize(input?: AvatarConfigLike | AvatarAppearance): AvatarAppearance {
  if (!input) return resolveAppearance(null);
  if ("top" in input || "bottom" in input || "footwear" in input) {
    return input as AvatarAppearance;
  }
  return resolveAppearance(input as AvatarConfigLike);
}

export default memo(function AvatarDisplay({
  appearance,
  size = "md",
  className = "",
}: AvatarDisplayProps) {
  const a = normalize(appearance);
  const px = SIZES[size] ?? SIZES.md;

  const skinBase = skinHex(a.skinTone);
  const skinShadow = shade(skinBase, -24);
  const skinDark = shade(skinBase, -52);
  const skinLight = shade(skinBase, 16);
  const hair = hairHex(a.hairColor);
  const hairShade = shade(hair, -28);
  const hairLight = shade(hair, 26);
  const eye = eyeHex(a.eyeColor);

  const m = BODY[a.bodyType] ?? BODY.average;
  const legLen = LEG_LEN[a.height] ?? LEG_LEN.medium;
  const cx = 100;

  // ── Skeleton layout ──────────────────────────────────────────────
  const topY = 110;          // shoulder line
  const torsoLen = 92;
  const hipY = topY + torsoLen;
  const waistY = topY + torsoLen * 0.58;
  const ankleY = hipY + legLen;

  // Head
  const hx = 100, hy = 58, hrx = 33, hry = 37;

  // ── Torso path ──────────────────────────────────────────────────
  const torso =
    `M ${cx - m.sh} ${topY} ` +
    `C ${cx - m.sh * 0.5} ${topY - 8}, ${cx + m.sh * 0.5} ${topY - 8}, ${cx + m.sh} ${topY} ` +
    `C ${cx + m.ch} ${topY + torsoLen * 0.3}, ${cx + m.wa} ${waistY - 8}, ${cx + m.wa} ${waistY} ` +
    `C ${cx + m.wa} ${waistY + 12}, ${cx + m.hip} ${hipY - 16}, ${cx + m.hip} ${hipY} ` +
    `Q ${cx} ${hipY + 12}, ${cx - m.hip} ${hipY} ` +
    `C ${cx - m.hip} ${hipY - 16}, ${cx - m.wa} ${waistY + 12}, ${cx - m.wa} ${waistY} ` +
    `C ${cx - m.wa} ${waistY - 8}, ${cx - m.ch} ${topY + torsoLen * 0.3}, ${cx - m.sh} ${topY} Z`;

  // ── Arm geometry ────────────────────────────────────────────────
  const armT = m.arm;
  const shY = topY + 6;
  const wristY = hipY - 6;
  const lShX = cx - m.sh + armT * 0.3, lWrX = cx - m.sh - armT * 0.2;
  const rShX = cx + m.sh - armT * 0.3, rWrX = cx + m.sh + armT * 0.2;
  const armL = `M ${lShX} ${shY} Q ${lShX - armT * 0.4} ${(shY + wristY) / 2} ${lWrX} ${wristY}`;
  const armR = `M ${rShX} ${shY} Q ${rShX + armT * 0.4} ${(shY + wristY) / 2} ${rWrX} ${wristY}`;

  // ── Leg geometry ────────────────────────────────────────────────
  const legT = m.leg;
  const lHipX = cx - m.hip * 0.46, lAnkX = cx - m.hip * 0.5;
  const rHipX = cx + m.hip * 0.46, rAnkX = cx + m.hip * 0.5;
  const legTopY = hipY - 4;
  const legL = `M ${lHipX} ${legTopY} L ${lAnkX} ${ankleY}`;
  const legR = `M ${rHipX} ${legTopY} L ${rAnkX} ${ankleY}`;

  const top = a.top;
  const bottom = a.bottom;
  const foot = a.footwear;

  const topColor = top?.color ?? "#E5E7EB";
  const topShade = shade(topColor, -26);
  const topLight = shade(topColor, 22);
  const botColor = bottom?.color ?? "#3B5998";
  const botShade = shade(botColor, -28);
  const footColor = foot?.color ?? "#F1F1F1";
  const footShade = shade(footColor, -34);

  // sleeve length: full for long-sleeve garments
  const longSleeve = top && ["hoodie", "jacket", "longsleeve", "armor", "robe"].includes(top.style);
  const shortBottom = bottom && bottom.style === "shorts";

  // ── Shoe path ───────────────────────────────────────────────────
  function shoe(footX: number, dir: number) {
    const y = ankleY;
    const w = legT;
    return (
      `M ${footX - w * 0.7} ${y - w * 0.5} ` +
      `L ${footX - w * 0.7} ${y + w * 0.2} ` +
      `Q ${footX - w * 0.7} ${y + w * 0.75} ${footX - w * 0.15} ${y + w * 0.75} ` +
      `L ${footX + dir * w * 1.25} ${y + w * 0.75} ` +
      `Q ${footX + dir * w * 1.6} ${y + w * 0.7} ${footX + dir * w * 1.5} ${y + w * 0.3} ` +
      `L ${footX + w * 0.55} ${y - w * 0.5} Z`
    );
  }

  // ── Eyes ────────────────────────────────────────────────────────
  const eyeY = 56, eyeLX = 88, eyeRX = 112;
  const eyeGeom: Record<string, { rx: number; ry: number; lid?: number }> = {
    round:  { rx: 5.2, ry: 5.6 },
    almond: { rx: 5.6, ry: 4.6, lid: 1.5 },
    narrow: { rx: 5.8, ry: 3.6, lid: 2.4 },
    wide:   { rx: 5.6, ry: 6.2 },
    sleepy: { rx: 5.2, ry: 4.0, lid: 3.0 },
    sharp:  { rx: 6.0, ry: 4.2, lid: 1.8 },
  };
  const eg = eyeGeom[a.eyeStyle] ?? eyeGeom.round;

  function renderEye(ex: number) {
    return (
      <g key={ex}>
        <ellipse cx={ex} cy={eyeY} rx={eg.rx} ry={eg.ry} fill="#FFFFFF" />
        <circle cx={ex} cy={eyeY + 0.4} r={Math.min(eg.rx, eg.ry) * 0.85} fill={eye} />
        <circle cx={ex} cy={eyeY + 0.6} r={Math.min(eg.rx, eg.ry) * 0.42} fill="#16151A" />
        <circle cx={ex - 1.3} cy={eyeY - 1.4} r={1.2} fill="rgba(255,255,255,0.95)" />
        {eg.lid && (
          <path
            d={`M ${ex - eg.rx - 0.5} ${eyeY - eg.ry + eg.lid * 0.2} Q ${ex} ${eyeY - eg.ry - 1} ${ex + eg.rx + 0.5} ${eyeY - eg.ry + eg.lid * 0.2}`}
            stroke={skinShadow} strokeWidth={eg.lid} fill="none" strokeLinecap="round"
          />
        )}
      </g>
    );
  }

  // ── Eyebrows ─────────────────────────────────────────────────────
  const browY = 47;
  function renderBrow(bx: number, mirror: number) {
    const w = 7;
    switch (a.eyebrowStyle) {
      case "thick":
        return <path d={`M ${bx - w} ${browY + 1} Q ${bx} ${browY - 3} ${bx + w} ${browY + 1}`} stroke={hairShade} strokeWidth={3.4} fill="none" strokeLinecap="round" />;
      case "thin":
        return <path d={`M ${bx - w} ${browY} Q ${bx} ${browY - 2.5} ${bx + w} ${browY}`} stroke={hairShade} strokeWidth={1.6} fill="none" strokeLinecap="round" />;
      case "arched":
        return <path d={`M ${bx - w} ${browY + 2} Q ${bx} ${browY - 5} ${bx + w} ${browY + 1}`} stroke={hairShade} strokeWidth={2.4} fill="none" strokeLinecap="round" />;
      case "flat":
        return <path d={`M ${bx - w} ${browY} L ${bx + w} ${browY}`} stroke={hairShade} strokeWidth={2.6} fill="none" strokeLinecap="round" />;
      case "angry":
        return <path d={`M ${bx - w} ${browY - (mirror > 0 ? 0 : 2.5)} L ${bx + w} ${browY - (mirror > 0 ? 2.5 : 0)}`} stroke={hairShade} strokeWidth={2.8} fill="none" strokeLinecap="round" />;
      default:
        return <path d={`M ${bx - w} ${browY + 1} Q ${bx} ${browY - 3} ${bx + w} ${browY}`} stroke={hairShade} strokeWidth={2.4} fill="none" strokeLinecap="round" />;
    }
  }

  // ── Nose ─────────────────────────────────────────────────────────
  function renderNose() {
    const ny = 66;
    switch (a.noseStyle) {
      case "button":
        return <ellipse cx={cx} cy={ny + 2} rx={2.6} ry={2.2} fill={skinShadow} />;
      case "pointed":
        return <path d={`M ${cx} ${ny - 4} L ${cx - 2.5} ${ny + 4} Q ${cx} ${ny + 6} ${cx + 2.5} ${ny + 4} Z`} fill={skinShadow} />;
      case "wide":
        return <path d={`M ${cx - 4} ${ny + 3} Q ${cx} ${ny + 6} ${cx + 4} ${ny + 3}`} stroke={skinShadow} strokeWidth={2.6} fill="none" strokeLinecap="round" />;
      case "roman":
        return <path d={`M ${cx - 1.5} ${ny - 6} Q ${cx + 2} ${ny} ${cx + 1} ${ny + 4} Q ${cx} ${ny + 5} ${cx - 3} ${ny + 4}`} stroke={skinShadow} strokeWidth={2} fill="none" strokeLinecap="round" />;
      default: // soft
        return <path d={`M ${cx - 1} ${ny - 3} Q ${cx + 1.5} ${ny + 3} ${cx - 2.5} ${ny + 4}`} stroke={skinShadow} strokeWidth={2} fill="none" strokeLinecap="round" />;
    }
  }

  // ── Mouth ────────────────────────────────────────────────────────
  function renderMouth() {
    const my = 80;
    switch (a.mouthStyle) {
      case "grin":
        return (
          <>
            <path d={`M ${cx - 9} ${my} Q ${cx} ${my + 10} ${cx + 9} ${my} Z`} fill="#7A2E2E" />
            <path d={`M ${cx - 8} ${my + 0.5} Q ${cx} ${my + 3} ${cx + 8} ${my + 0.5}`} stroke="#FFFFFF" strokeWidth={3} fill="none" strokeLinecap="round" />
          </>
        );
      case "neutral":
        return <path d={`M ${cx - 7} ${my + 2} L ${cx + 7} ${my + 2}`} stroke={skinDark} strokeWidth={2.2} fill="none" strokeLinecap="round" />;
      case "smirk":
        return <path d={`M ${cx - 7} ${my + 3} Q ${cx + 2} ${my + 4} ${cx + 8} ${my - 1}`} stroke={skinDark} strokeWidth={2.4} fill="none" strokeLinecap="round" />;
      case "open":
        return <ellipse cx={cx} cy={my + 3} rx={5} ry={4} fill="#7A2E2E" />;
      case "frown":
        return <path d={`M ${cx - 7} ${my + 4} Q ${cx} ${my} ${cx + 7} ${my + 4}`} stroke={skinDark} strokeWidth={2.4} fill="none" strokeLinecap="round" />;
      default: // smile
        return <path d={`M ${cx - 8} ${my} Q ${cx} ${my + 7} ${cx + 8} ${my}`} stroke={skinDark} strokeWidth={2.4} fill="none" strokeLinecap="round" />;
    }
  }

  // ── Facial hair ──────────────────────────────────────────────────
  function renderFacialHair() {
    if (a.facialHair === "none") return null;
    const jaw = `M ${cx - 26} ${66} Q ${cx - 28} ${88} ${cx} ${94} Q ${cx + 28} ${88} ${cx + 26} ${66} Q ${cx + 14} ${82} ${cx} ${82} Q ${cx - 14} ${82} ${cx - 26} ${66} Z`;
    switch (a.facialHair) {
      case "stubble":
        return <path d={jaw} fill={hairShade} opacity={0.32} />;
      case "mustache":
        return <path d={`M ${cx - 9} ${76} Q ${cx} ${80} ${cx + 9} ${76} Q ${cx + 5} ${79} ${cx} ${78} Q ${cx - 5} ${79} ${cx - 9} ${76} Z`} fill={hairShade} />;
      case "goatee":
        return (
          <>
            <path d={`M ${cx - 9} ${76} Q ${cx} ${79} ${cx + 9} ${76} Q ${cx + 5} ${78.5} ${cx} ${78} Q ${cx - 5} ${78.5} ${cx - 9} ${76} Z`} fill={hairShade} />
            <path d={`M ${cx - 7} ${84} Q ${cx} ${94} ${cx + 7} ${84} Q ${cx} ${88} ${cx - 7} ${84} Z`} fill={hairShade} />
          </>
        );
      case "shortbeard":
        return <path d={jaw} fill={hairShade} opacity={0.92} />;
      case "fullbeard":
        return (
          <path
            d={`M ${cx - 28} ${60} Q ${cx - 32} ${92} ${cx} ${102} Q ${cx + 32} ${92} ${cx + 28} ${60} Q ${cx + 16} ${80} ${cx} ${80} Q ${cx - 16} ${80} ${cx - 28} ${60} Z`}
            fill={hairShade}
          />
        );
      default:
        return null;
    }
  }

  // ── Hair (back strands behind the head) ──────────────────────────
  function renderHairBack() {
    if (a.hairStyle === "none" || a.hairStyle === "buzz") return null;
    switch (a.hairStyle) {
      case "long":
      case "wavy":
        return <path d={`M 66 50 Q 56 110 70 150 Q 80 158 86 150 Q 78 110 80 60 Z M 134 50 Q 144 110 130 150 Q 120 158 114 150 Q 122 110 120 60 Z`} fill={hair} />;
      case "bob":
        return <path d={`M 64 48 Q 58 92 74 100 Q 80 102 84 96 L 82 60 Z M 136 48 Q 142 92 126 100 Q 120 102 116 96 L 118 60 Z`} fill={hair} />;
      case "ponytail":
        return (
          <>
            <path d={`M 128 36 Q 158 50 150 96 Q 146 118 134 112 Q 144 80 124 52 Z`} fill={hair} />
            <ellipse cx={132} cy={40} rx={6} ry={5} fill={hairShade} />
          </>
        );
      case "dreads":
        return (
          <>
            {[68, 80, 120, 132].map((x, i) => (
              <rect key={i} x={x - 3} y={48} width={6} height={92} rx={3} fill={i % 2 ? hair : hairShade} />
            ))}
          </>
        );
      case "braids":
        return (
          <>
            <path d={`M 70 56 L 64 130 Q 70 138 76 130 L 78 60 Z`} fill={hair} />
            <path d={`M 130 56 L 136 130 Q 130 138 124 130 L 122 60 Z`} fill={hair} />
          </>
        );
      case "afro":
        return <circle cx={hx} cy={48} r={42} fill={hair} />;
      case "coils":
        return <circle cx={hx} cy={50} r={38} fill={hair} />;
      default:
        return null;
    }
  }

  // ── Hair (front / crown) ─────────────────────────────────────────
  const cap = `M 67 56 C 63 28 80 20 100 20 C 120 20 137 28 133 56 C 126 40 114 34 100 34 C 86 34 74 40 67 56 Z`;
  function renderHairFront() {
    switch (a.hairStyle) {
      case "none":
        return null;
      case "buzz":
        return <path d={cap} fill={hair} opacity={0.88} />;
      case "fade":
        return (
          <>
            <path d={cap} fill={hair} />
            <path d="M 67 56 Q 70 48 76 50 L 74 58 Z M 133 56 Q 130 48 124 50 L 126 58 Z" fill={hairShade} opacity={0.5} />
          </>
        );
      case "undercut":
        return (
          <>
            <path d="M 70 50 C 68 26 82 20 100 20 C 118 20 132 26 130 50 C 124 36 114 32 100 32 C 86 32 76 36 70 50 Z" fill={hair} />
            <path d="M 96 20 Q 122 22 128 46 L 120 46 Q 116 30 96 28 Z" fill={hairLight} opacity={0.5} />
          </>
        );
      case "short":
        return (
          <>
            <path d={cap} fill={hair} />
            <path d="M 67 56 L 68 66 Q 72 64 72 56 Z M 133 56 L 132 66 Q 128 64 128 56 Z" fill={hair} />
            <path d="M 78 30 Q 100 24 122 30" stroke={hairLight} strokeWidth={2} fill="none" opacity={0.5} strokeLinecap="round" />
          </>
        );
      case "medium":
        return (
          <>
            <path d={cap} fill={hair} />
            <path d="M 67 54 L 66 74 Q 72 72 73 56 Z M 133 54 L 134 74 Q 128 72 127 56 Z" fill={hair} />
          </>
        );
      case "long":
        return (
          <>
            <path d={cap} fill={hair} />
            <path d="M 67 54 Q 62 78 70 86 L 76 60 Z M 133 54 Q 138 78 130 86 L 124 60 Z" fill={hair} />
          </>
        );
      case "wavy":
        return (
          <>
            <path d="M 67 56 C 63 26 80 20 100 20 C 120 20 137 26 133 56 Q 124 46 118 52 Q 110 38 100 44 Q 90 38 82 52 Q 76 46 67 56 Z" fill={hair} />
          </>
        );
      case "curly":
        return (
          <>
            <path d={cap} fill={hair} />
            {[72, 84, 100, 116, 128].map((x, i) => (
              <circle key={i} cx={x} cy={i % 2 ? 28 : 34} r={9} fill={hair} />
            ))}
            {[68, 132].map((x, i) => <circle key={`s${i}`} cx={x} cy={48} r={7} fill={hair} />)}
          </>
        );
      case "afro":
        return <circle cx={hx} cy={42} r={30} fill={hairLight} opacity={0.25} />;
      case "coils":
        return (
          <>
            {[74, 88, 100, 112, 126].map((x, i) => <circle key={i} cx={x} cy={30 + (i % 2) * 4} r={6} fill={hairShade} />)}
          </>
        );
      case "dreads":
        return <path d={cap} fill={hair} />;
      case "cornrows":
        return (
          <>
            <path d={cap} fill={hair} />
            {[78, 90, 100, 110, 122].map((x, i) => (
              <path key={i} d={`M ${x} 22 L ${x} 52`} stroke={hairShade} strokeWidth={2.2} strokeLinecap="round" />
            ))}
          </>
        );
      case "braids":
        return <path d={cap} fill={hair} />;
      case "mohawk":
        return (
          <>
            <path d="M 70 54 Q 74 44 82 48 L 80 56 Z M 130 54 Q 126 44 118 48 L 120 56 Z" fill={hairShade} />
            <path d="M 90 52 Q 88 14 100 10 Q 112 14 110 52 Z" fill={hair} />
            <path d="M 96 50 Q 95 18 100 12 Q 105 18 104 50 Z" fill={hairLight} opacity={0.4} />
          </>
        );
      case "spiky":
        return (
          <>
            <path d={cap} fill={hair} />
            {[72, 84, 96, 108, 120, 130].map((x, i) => (
              <path key={i} d={`M ${x - 5} 30 L ${x} ${12 + (i % 2) * 4} L ${x + 5} 30 Z`} fill={hair} />
            ))}
          </>
        );
      case "ponytail":
        return <path d={cap} fill={hair} />;
      case "bun":
        return (
          <>
            <path d={cap} fill={hair} />
            <circle cx={hx} cy={18} r={11} fill={hair} />
            <circle cx={hx} cy={18} r={11} fill={hairShade} opacity={0.25} />
          </>
        );
      case "pixie":
        return (
          <>
            <path d="M 67 54 C 63 26 80 20 100 20 C 120 20 137 26 133 54 C 124 40 118 50 108 44 Q 100 34 92 44 Q 80 40 67 54 Z" fill={hair} />
            <path d="M 100 22 Q 124 26 130 50 L 122 48 Q 116 30 100 30 Z" fill={hairLight} opacity={0.4} />
          </>
        );
      case "bob":
        return <path d={cap} fill={hair} />;
      default:
        return <path d={cap} fill={hair} />;
    }
  }

  // ── Accessory (face / jewelry) ───────────────────────────────────
  function renderAccessory() {
    if (!a.accessory) return null;
    const col = a.accessory.color;
    switch (a.accessory.style) {
      case "glasses":
        return (
          <g>
            <circle cx={eyeLX} cy={eyeY} r={9} fill="none" stroke={col} strokeWidth={2.4} />
            <circle cx={eyeRX} cy={eyeY} r={9} fill="none" stroke={col} strokeWidth={2.4} />
            <line x1={eyeLX + 9} y1={eyeY} x2={eyeRX - 9} y2={eyeY} stroke={col} strokeWidth={2} />
            <line x1={eyeLX - 9} y1={eyeY} x2={68} y2={eyeY - 2} stroke={col} strokeWidth={2} strokeLinecap="round" />
            <line x1={eyeRX + 9} y1={eyeY} x2={132} y2={eyeY - 2} stroke={col} strokeWidth={2} strokeLinecap="round" />
          </g>
        );
      case "shades":
        return (
          <g>
            <rect x={eyeLX - 11} y={eyeY - 7} width={20} height={14} rx={5} fill={col} opacity={0.94} />
            <rect x={eyeRX - 9} y={eyeY - 7} width={20} height={14} rx={5} fill={col} opacity={0.94} />
            <rect x={eyeLX + 9} y={eyeY - 2} width={4} height={4} rx={2} fill={shade(col, -20)} />
            <rect x={eyeLX - 8} y={eyeY - 5} width={7} height={3} rx={1.5} fill="rgba(255,255,255,0.3)" />
            <rect x={eyeRX - 6} y={eyeY - 5} width={7} height={3} rx={1.5} fill="rgba(255,255,255,0.3)" />
            <line x1={eyeLX - 11} y1={eyeY - 3} x2={68} y2={eyeY - 5} stroke={col} strokeWidth={2.2} strokeLinecap="round" />
            <line x1={eyeRX + 11} y1={eyeY - 3} x2={132} y2={eyeY - 5} stroke={col} strokeWidth={2.2} strokeLinecap="round" />
          </g>
        );
      case "visor":
        return (
          <g>
            <path d={`M 66 ${eyeY - 6} Q 100 ${eyeY - 12} 134 ${eyeY - 6} L 132 ${eyeY + 6} Q 100 ${eyeY + 10} 68 ${eyeY + 6} Z`} fill={col} opacity={0.92} />
            <path d={`M 72 ${eyeY - 3} Q 100 ${eyeY - 7} 128 ${eyeY - 3}`} stroke="rgba(255,255,255,0.45)" strokeWidth={2} fill="none" strokeLinecap="round" />
          </g>
        );
      case "earrings":
        return (
          <g>
            <circle cx={67} cy={72} r={3} fill={col} />
            <circle cx={133} cy={72} r={3} fill={col} />
          </g>
        );
      case "chain":
        return <path d={`M 84 104 Q 100 118 116 104`} stroke={col} strokeWidth={3} fill="none" strokeLinecap="round" />;
      case "eyepatch":
        return (
          <g>
            <line x1={68} y1={eyeY - 8} x2={132} y2={eyeY - 6} stroke={col} strokeWidth={2.4} />
            <rect x={eyeRX - 9} y={eyeY - 8} width={18} height={16} rx={4} fill={col} />
          </g>
        );
      default:
        return null;
    }
  }

  // ── Mask ─────────────────────────────────────────────────────────
  function renderMask() {
    if (!a.mask) return null;
    const col = a.mask.color;
    switch (a.mask.style) {
      case "ninja":
        return (
          <g>
            <path d={`M 67 ${eyeY + 4} Q 100 ${eyeY + 2} 133 ${eyeY + 4} L 132 94 Q 100 100 68 94 Z`} fill={col} />
            <path d={`M 67 ${eyeY - 8} Q 100 ${eyeY - 12} 133 ${eyeY - 8} L 133 ${eyeY - 2} Q 100 ${eyeY - 5} 67 ${eyeY - 2} Z`} fill={col} />
          </g>
        );
      case "operative":
        return <path d={`M 68 ${eyeY + 6} Q 100 ${eyeY + 4} 132 ${eyeY + 6} L 130 92 Q 100 100 70 92 Z`} fill={col} />;
      case "mage":
        return (
          <g>
            <path d={`M 64 ${eyeY - 10} Q 100 ${eyeY - 16} 136 ${eyeY - 10} L 134 ${eyeY + 8} Q 100 ${eyeY + 4} 66 ${eyeY + 8} Z`} fill={col} opacity={0.96} />
            <ellipse cx={eyeLX} cy={eyeY} rx={4} ry={2.5} fill={shade(col, 40)} opacity={0.6} />
            <ellipse cx={eyeRX} cy={eyeY} rx={4} ry={2.5} fill={shade(col, 40)} opacity={0.6} />
          </g>
        );
      case "champion":
        return (
          <g>
            <path d={`M 68 ${eyeY + 4} Q 100 ${eyeY + 2} 132 ${eyeY + 4} L 130 92 Q 100 100 70 92 Z`} fill={col} />
            <path d={`M 80 86 Q 100 92 120 86`} stroke={shade(col, -30)} strokeWidth={2} fill="none" />
          </g>
        );
      default:
        return null;
    }
  }

  // ── Headwear ─────────────────────────────────────────────────────
  function renderHeadwear() {
    if (!a.headwear) return null;
    const col = a.headwear.color;
    const cs = shade(col, -28);
    switch (a.headwear.style) {
      case "cap":
        return (
          <g>
            <path d="M 66 50 Q 100 22 134 50 Q 100 38 66 50 Z" fill={col} />
            <path d="M 66 50 Q 50 52 44 58 Q 60 56 70 54 Z" fill={cs} />
            <ellipse cx={hx} cy={28} rx={3} ry={3} fill={cs} />
          </g>
        );
      case "beanie":
        return (
          <g>
            <path d="M 64 48 Q 100 18 136 48 L 136 54 Q 100 44 64 54 Z" fill={col} />
            <rect x={62} y={50} width={76} height={8} rx={4} fill={cs} />
          </g>
        );
      case "bandana":
        return (
          <g>
            <path d="M 65 46 Q 100 30 135 46 L 134 54 Q 100 46 66 54 Z" fill={col} />
            <path d="M 132 50 L 144 46 L 142 58 Z" fill={cs} />
          </g>
        );
      case "hood":
        return (
          <g>
            <path d="M 60 60 Q 56 20 100 18 Q 144 20 140 60 Q 130 40 100 38 Q 70 40 60 60 Z" fill={col} />
            <path d="M 72 54 Q 100 40 128 54 Q 100 50 72 54 Z" fill={cs} opacity={0.6} />
          </g>
        );
      case "headphones":
        return (
          <g>
            <path d="M 64 52 Q 100 12 136 52" stroke={cs} strokeWidth={5} fill="none" strokeLinecap="round" />
            <rect x={58} y={48} width={12} height={20} rx={5} fill={col} />
            <rect x={130} y={48} width={12} height={20} rx={5} fill={col} />
          </g>
        );
      case "helmet":
        return (
          <g>
            <path d="M 64 56 Q 60 22 100 22 Q 140 22 136 56 Q 100 44 64 56 Z" fill={col} />
            <rect x={62} y={52} width={76} height={8} rx={4} fill={cs} />
            <rect x={88} y={56} width={24} height={4} rx={2} fill="rgba(0,0,0,0.3)" />
          </g>
        );
      case "crown":
        return (
          <g>
            <path d="M 70 44 L 74 24 L 86 38 L 100 20 L 114 38 L 126 24 L 130 44 Z" fill={col} stroke={cs} strokeWidth={1.5} />
            <circle cx={100} cy={30} r={2.6} fill="#E84393" />
            <circle cx={80} cy={36} r={2} fill="#2D7FF9" />
            <circle cx={120} cy={36} r={2} fill="#2D7FF9" />
          </g>
        );
      default:
        return null;
    }
  }

  // ── Back item (behind body) ──────────────────────────────────────
  function renderBack() {
    if (!a.back) return null;
    const col = a.back.color;
    const cs = shade(col, -26);
    switch (a.back.style) {
      case "cape":
        return (
          <path
            d={`M ${cx - m.sh + 4} ${topY} Q ${cx - m.hip - 18} ${hipY + 10} ${cx - m.hip - 6} ${ankleY - 16} Q ${cx} ${ankleY - 4} ${cx + m.hip + 6} ${ankleY - 16} Q ${cx + m.sh + 14} ${hipY + 10} ${cx + m.sh - 4} ${topY} Z`}
            fill={col} opacity={0.92}
          />
        );
      case "wings":
        return (
          <g opacity={0.95}>
            <path d={`M ${cx - 8} ${topY + 4} Q ${cx - 70} ${topY - 30} ${cx - 64} ${hipY - 10} Q ${cx - 40} ${waistY} ${cx - 8} ${waistY - 6} Z`} fill={col} />
            <path d={`M ${cx + 8} ${topY + 4} Q ${cx + 70} ${topY - 30} ${cx + 64} ${hipY - 10} Q ${cx + 40} ${waistY} ${cx + 8} ${waistY - 6} Z`} fill={col} />
            <path d={`M ${cx - 8} ${topY + 4} Q ${cx - 56} ${topY - 14} ${cx - 54} ${waistY - 8}`} stroke={cs} strokeWidth={2} fill="none" />
            <path d={`M ${cx + 8} ${topY + 4} Q ${cx + 56} ${topY - 14} ${cx + 54} ${waistY - 8}`} stroke={cs} strokeWidth={2} fill="none" />
          </g>
        );
      case "backpack":
        return (
          <g>
            <rect x={cx - m.wa - 6} y={topY + 10} width={m.wa * 2 + 12} height={torsoLen * 0.7} rx={10} fill={col} />
            <rect x={cx - m.wa - 6} y={topY + 26} width={m.wa * 2 + 12} height={8} rx={4} fill={cs} />
          </g>
        );
      case "jetpack":
        return (
          <g>
            <rect x={cx - m.wa - 10} y={topY + 8} width={14} height={torsoLen * 0.6} rx={7} fill={col} />
            <rect x={cx + m.wa - 4} y={topY + 8} width={14} height={torsoLen * 0.6} rx={7} fill={col} />
            <path d={`M ${cx - m.wa - 5} ${topY + 8 + torsoLen * 0.6} q 3 14 7 0 Z`} fill="#FF8A3D" opacity={0.8} />
            <path d={`M ${cx + m.wa + 1} ${topY + 8 + torsoLen * 0.6} q 3 14 7 0 Z`} fill="#FF8A3D" opacity={0.8} />
          </g>
        );
      default:
        return null;
    }
  }

  // ── Effects ──────────────────────────────────────────────────────
  function renderEffectBack() {
    if (!a.effect) return null;
    const col = a.effect.color;
    if (a.effect.style === "aura" || a.effect.style === "flames" || a.effect.style === "electric" || a.effect.style === "shadow") {
      return <ellipse cx={cx} cy={hipY - 10} rx={m.sh + 26} ry={torsoLen * 1.3} fill={col} opacity={0.14} />;
    }
    return null;
  }
  function renderEffectFront() {
    if (!a.effect) return null;
    const col = a.effect.color;
    switch (a.effect.style) {
      case "sparkle":
        return (
          <g>
            {[[40, 60], [160, 90], [44, 180], [158, 200], [150, 40]].map(([x, y], i) => (
              <path key={i} d={`M ${x} ${y - 6} L ${x + 1.8} ${y - 1.8} L ${x + 6} ${y} L ${x + 1.8} ${y + 1.8} L ${x} ${y + 6} L ${x - 1.8} ${y + 1.8} L ${x - 6} ${y} L ${x - 1.8} ${y - 1.8} Z`} fill={col} opacity={0.9} />
            ))}
          </g>
        );
      case "flames":
        return (
          <g opacity={0.6}>
            <path d={`M ${cx - m.sh - 8} ${hipY} q -6 -30 6 -50 q -2 24 10 30 q 0 -16 8 -26 q 2 30 -8 46 Z`} fill={col} />
            <path d={`M ${cx + m.sh + 8} ${hipY} q 6 -30 -6 -50 q 2 24 -10 30 q 0 -16 -8 -26 q -2 30 8 46 Z`} fill={col} />
          </g>
        );
      case "electric":
        return (
          <g stroke={col} strokeWidth={2} fill="none" opacity={0.8} strokeLinecap="round">
            <path d={`M ${cx - m.sh - 10} ${topY + 20} l 8 10 l -6 6 l 10 12`} />
            <path d={`M ${cx + m.sh + 10} ${topY + 30} l -8 10 l 6 6 l -10 12`} />
          </g>
        );
      case "shadow":
        return <ellipse cx={cx} cy={ankleY + legT * 0.8} rx={m.hip + 14} ry={8} fill={col} opacity={0.5} />;
      default:
        return null;
    }
  }

  const emoteClass = a.emote ? `emote-${a.emote}` : "";

  return (
    <div className={emoteClass} style={{ display: "inline-block", lineHeight: 0 }}>
      <svg
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        width={px}
        height={Math.round(px * (VB_H / VB_W))}
        className={className}
        style={{ overflow: "visible" }}
      >
        {/* ground shadow */}
        <ellipse cx={cx} cy={ankleY + legT * 0.95} rx={m.hip + 10} ry={6} fill="rgba(0,0,0,0.16)" />

        {renderEffectBack()}
        {renderBack()}

        {/* ── Legs ── */}
        <path d={legL} stroke={shortBottom ? skinShadow : botShade} strokeWidth={legT + 2} fill="none" strokeLinecap="round" />
        <path d={legR} stroke={shortBottom ? skinShadow : botShade} strokeWidth={legT + 2} fill="none" strokeLinecap="round" />
        <path d={legL} stroke={shortBottom ? skinBase : botColor} strokeWidth={legT} fill="none" strokeLinecap="round" />
        <path d={legR} stroke={shortBottom ? skinBase : botColor} strokeWidth={legT} fill="none" strokeLinecap="round" />
        {/* shorts cover upper legs */}
        {shortBottom && (
          <>
            <path d={`M ${lHipX} ${legTopY} L ${lAnkX + (lHipX - lAnkX) * 0.5} ${legTopY + legLen * 0.45}`} stroke={botColor} strokeWidth={legT + 1} fill="none" strokeLinecap="round" />
            <path d={`M ${rHipX} ${legTopY} L ${rAnkX + (rHipX - rAnkX) * 0.5} ${legTopY + legLen * 0.45}`} stroke={botColor} strokeWidth={legT + 1} fill="none" strokeLinecap="round" />
          </>
        )}

        {/* ── Shoes ── */}
        <path d={shoe(lAnkX, -1)} fill={footColor} stroke={footShade} strokeWidth={1.5} />
        <path d={shoe(rAnkX, 1)} fill={footColor} stroke={footShade} strokeWidth={1.5} />
        <path d={`M ${lAnkX - legT * 0.6} ${ankleY + legT * 0.72} L ${lAnkX - legT * 1.4} ${ankleY + legT * 0.72}`} stroke={footShade} strokeWidth={2} strokeLinecap="round" opacity={0.001} />

        {/* ── Arms (skin base) ── */}
        <path d={armL} stroke={skinBase} strokeWidth={armT} fill="none" strokeLinecap="round" />
        <path d={armR} stroke={skinBase} strokeWidth={armT} fill="none" strokeLinecap="round" />

        {/* ── Torso (clothing) ── */}
        <path d={torso} fill={topColor} stroke={topShade} strokeWidth={1.5} />
        <path d={`M ${cx - m.sh + 5} ${topY + 3} Q ${cx} ${topY - 2} ${cx + m.sh - 5} ${topY + 3}`} stroke={topLight} strokeWidth={3} fill="none" opacity={0.4} strokeLinecap="round" />
        {top?.style === "hoodie" && (
          <path d={`M ${cx - 14} ${topY - 2} Q ${cx} ${topY + 14} ${cx + 14} ${topY - 2}`} stroke={topShade} strokeWidth={3} fill="none" />
        )}
        {top?.style === "jacket" && (
          <line x1={cx} y1={topY} x2={cx} y2={hipY - 6} stroke={topShade} strokeWidth={2} />
        )}
        {top?.style === "armor" && (
          <>
            <path d={`M ${cx - m.ch * 0.7} ${topY + 16} Q ${cx} ${topY + 24} ${cx + m.ch * 0.7} ${topY + 16}`} stroke="rgba(255,255,255,0.25)" strokeWidth={3} fill="none" />
            <line x1={cx} y1={topY + 6} x2={cx} y2={waistY} stroke={topShade} strokeWidth={2} />
          </>
        )}
        {top?.style === "robe" && (
          <path d={`M ${cx} ${topY} L ${cx} ${hipY}`} stroke={topShade} strokeWidth={2} />
        )}

        {/* ── Sleeves (over arms) ── */}
        {(() => {
          const sleeveLen = longSleeve ? 1.0 : 0.42;
          const lMidX = lShX + (lWrX - lShX) * sleeveLen;
          const lMidY = shY + (wristY - shY) * sleeveLen;
          const rMidX = rShX + (rWrX - rShX) * sleeveLen;
          const rMidY = shY + (wristY - shY) * sleeveLen;
          return (
            <>
              <path d={`M ${lShX} ${shY} Q ${lShX - armT * 0.4} ${(shY + lMidY) / 2} ${lMidX} ${lMidY}`} stroke={topColor} strokeWidth={armT + 2} fill="none" strokeLinecap="round" />
              <path d={`M ${rShX} ${shY} Q ${rShX + armT * 0.4} ${(shY + rMidY) / 2} ${rMidX} ${rMidY}`} stroke={topColor} strokeWidth={armT + 2} fill="none" strokeLinecap="round" />
            </>
          );
        })()}

        {/* ── Hands ── */}
        <circle cx={lWrX} cy={wristY} r={armT * 0.55} fill={skinBase} />
        <circle cx={rWrX} cy={wristY} r={armT * 0.55} fill={skinBase} />

        {renderEffectFront()}

        {/* ── Back hair (behind head) ── */}
        {renderHairBack()}

        {/* ── Neck ── */}
        <path d={`M ${cx - 9} 86 Q ${cx - 10} 98 ${cx} 100 Q ${cx + 10} 98 ${cx + 9} 86 Z`} fill={skinShadow} />
        <rect x={cx - 8} y={84} width={16} height={12} rx={5} fill={skinBase} />

        {/* ── Ears ── */}
        <ellipse cx={hx - hrx + 2} cy={hy + 4} rx={5} ry={7} fill={skinBase} />
        <ellipse cx={hx + hrx - 2} cy={hy + 4} rx={5} ry={7} fill={skinBase} />

        {/* ── Head ── */}
        <ellipse cx={hx} cy={hy} rx={hrx} ry={hry} fill={skinBase} />
        <ellipse cx={hx + hrx * 0.45} cy={hy + 2} rx={hrx * 0.5} ry={hry * 0.8} fill={skinShadow} opacity={0.18} />
        <ellipse cx={hx - hrx * 0.4} cy={hy - hry * 0.4} rx={hrx * 0.35} ry={hry * 0.3} fill={skinLight} opacity={0.3} />

        {/* ── Face ── */}
        {renderBrow(eyeLX, 1)}
        {renderBrow(eyeRX, -1)}
        {renderEye(eyeLX)}
        {renderEye(eyeRX)}
        {renderNose()}
        {renderMouth()}
        {renderFacialHair()}

        {/* ── Front hair (crown) ── */}
        {renderHairFront()}

        {/* ── Face accessory + mask ── */}
        {renderMask()}
        {renderAccessory()}

        {/* ── Headwear ── */}
        {renderHeadwear()}
      </svg>
    </div>
  );
});
