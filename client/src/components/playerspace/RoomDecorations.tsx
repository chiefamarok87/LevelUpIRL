import { useRef } from "react";
import { X } from "lucide-react";
import type { DecorationItem } from "@shared/schema";

function DecorationSprite({ type }: { type: string }) {
  const common = { width: "100%", height: "100%", viewBox: "0 0 64 64" } as const;
  switch (type) {
    case "plant":
      return (
        <svg {...common}><rect x="22" y="42" width="20" height="16" rx="2" fill="hsl(25 50% 40%)" /><path d="M32 42 C20 30 18 18 24 12 C28 22 32 26 32 32 C32 26 36 22 40 12 C46 18 44 30 32 42Z" fill="hsl(140 55% 38%)" /></svg>
      );
    case "neon-sign":
      return (
        <svg {...common}><rect x="6" y="20" width="52" height="24" rx="4" fill="none" stroke="hsl(320 100% 60%)" strokeWidth="3" style={{ filter: "drop-shadow(0 0 4px hsl(320 100% 60%))" }} /><text x="32" y="37" textAnchor="middle" fontSize="11" fontFamily="monospace" fontWeight="700" fill="hsl(190 100% 60%)" style={{ filter: "drop-shadow(0 0 3px hsl(190 100% 60%))" }}>LVL UP</text></svg>
      );
    case "trophy-shelf":
      return (
        <svg {...common}><rect x="6" y="44" width="52" height="6" fill="hsl(30 40% 30%)" /><path d="M24 14h16v8a8 8 0 01-16 0z" fill="hsl(45 90% 55%)" /><rect x="30" y="30" width="4" height="8" fill="hsl(45 80% 45%)" /><rect x="24" y="38" width="16" height="6" rx="1" fill="hsl(45 80% 45%)" /></svg>
      );
    case "bookshelf":
      return (
        <svg {...common}><rect x="10" y="8" width="44" height="48" rx="2" fill="hsl(28 45% 28%)" />{[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => <rect key={`${r}-${c}`} x={14 + c * 9} y={12 + r * 15} width="7" height="12" fill={`hsl(${(r * 4 + c) * 40} 60% 50%)`} />))}</svg>
      );
    case "gaming-chair":
      return (
        <svg {...common}><rect x="20" y="10" width="24" height="30" rx="6" fill="hsl(0 70% 40%)" /><rect x="24" y="14" width="16" height="24" rx="4" fill="hsl(0 0% 15%)" /><rect x="22" y="40" width="20" height="8" rx="2" fill="hsl(0 0% 20%)" /><rect x="30" y="48" width="4" height="8" fill="hsl(0 0% 25%)" /></svg>
      );
    case "arcade-cabinet":
      return (
        <svg {...common}><rect x="16" y="8" width="32" height="48" rx="3" fill="hsl(265 50% 35%)" /><rect x="20" y="14" width="24" height="16" rx="2" fill="hsl(190 90% 55%)" /><circle cx="26" cy="38" r="3" fill="hsl(45 90% 55%)" /><circle cx="38" cy="38" r="3" fill="hsl(0 80% 55%)" /></svg>
      );
    case "computer-setup":
      return (
        <svg {...common}><rect x="6" y="14" width="22" height="16" rx="2" fill="hsl(210 60% 40%)" /><rect x="36" y="14" width="22" height="16" rx="2" fill="hsl(280 60% 45%)" /><rect x="8" y="44" width="48" height="4" fill="hsl(0 0% 25%)" /><rect x="22" y="34" width="20" height="10" fill="hsl(0 0% 18%)" /></svg>
      );
    case "aquarium":
      return (
        <svg {...common}><rect x="10" y="16" width="44" height="32" rx="3" fill="hsl(195 80% 45% / .55)" stroke="hsl(195 50% 60%)" strokeWidth="2" /><circle cx="26" cy="32" r="4" fill="hsl(30 90% 55%)" /><circle cx="40" cy="38" r="3" fill="hsl(45 90% 60%)" /><circle cx="34" cy="22" r="1.5" fill="white" /></svg>
      );
    case "workout-bench":
      return (
        <svg {...common}><rect x="14" y="30" width="36" height="6" rx="3" fill="hsl(0 0% 25%)" /><rect x="18" y="36" width="4" height="14" fill="hsl(0 0% 30%)" /><rect x="42" y="36" width="4" height="14" fill="hsl(0 0% 30%)" /><circle cx="14" cy="22" r="6" fill="hsl(0 0% 20%)" /><circle cx="50" cy="22" r="6" fill="hsl(0 0% 20%)" /><rect x="14" y="21" width="36" height="2" fill="hsl(0 0% 40%)" /></svg>
      );
    case "achievement-wall":
      return (
        <svg {...common}>{[0, 1].map((r) => [0, 1, 2].map((c) => <rect key={`${r}-${c}`} x={12 + c * 15} y={12 + r * 22} width="12" height="16" rx="1" fill="hsl(45 80% 50% / .3)" stroke="hsl(45 80% 55%)" strokeWidth="1.5" />))}</svg>
      );
    case "pet-house":
      return (
        <svg {...common}><path d="M14 30 L32 14 L50 30Z" fill="hsl(0 60% 45%)" /><rect x="18" y="30" width="28" height="22" rx="2" fill="hsl(30 45% 35%)" /><circle cx="32" cy="42" r="7" fill="hsl(0 0% 10%)" /></svg>
      );
    default:
      return <svg {...common}><circle cx="32" cy="32" r="16" fill="hsl(265 60% 55%)" /></svg>;
  }
}

interface RoomDecorationsProps {
  decorations: DecorationItem[];
  editing?: boolean;
  onChange?: (decorations: DecorationItem[]) => void;
}

export default function RoomDecorations({ decorations, editing = false, onChange }: RoomDecorationsProps) {
  const layerRef = useRef<HTMLDivElement>(null);

  const handlePointerDown = (e: React.PointerEvent, id: string) => {
    if (!editing || !onChange) return;
    e.preventDefault();
    e.stopPropagation();
    const layer = layerRef.current;
    if (!layer) return;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);

    const move = (ev: PointerEvent) => {
      const rect = layer.getBoundingClientRect();
      const x = Math.min(100, Math.max(0, ((ev.clientX - rect.left) / rect.width) * 100));
      const y = Math.min(100, Math.max(0, ((ev.clientY - rect.top) / rect.height) * 100));
      onChange(decorations.map((d) => (d.id === id ? { ...d, x, y } : d)));
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  return (
    <div ref={layerRef} className={`absolute inset-0 ${editing ? "" : "pointer-events-none"}`} aria-hidden="true">
      {decorations.map((d) => (
        <div
          key={d.id}
          className={`absolute ps-animate-bob ${editing ? "cursor-move ps-glow-ring rounded-md" : ""}`}
          style={{
            left: `${d.x}%`,
            top: `${d.y}%`,
            width: `${72 * (d.scale || 1)}px`,
            height: `${72 * (d.scale || 1)}px`,
            transform: "translate(-50%, -50%)",
            touchAction: "none",
          }}
          onPointerDown={(e) => handlePointerDown(e, d.id)}
          data-testid={`decoration-${d.type}-${d.id}`}
        >
          <DecorationSprite type={d.type} />
          {editing && onChange && (
            <button
              type="button"
              className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => onChange(decorations.filter((x) => x.id !== d.id))}
              data-testid={`button-remove-decoration-${d.id}`}
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
