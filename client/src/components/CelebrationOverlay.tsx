import { useEffect, useMemo, useRef, useState } from "react";
import { Sparkles, Trophy, ChevronsUp } from "lucide-react";
import AvatarDisplay from "@/components/AvatarDisplay";
import { type AvatarAppearance } from "@shared/avatarCatalog";

interface CelebrationOverlayProps {
  variant: "quest" | "all" | "levelup";
  message: string;
  subMessage?: string;
  level?: number;
  avatarAppearance?: AvatarAppearance | null;
  onDone: () => void;
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    setReduced(mq.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  return reduced;
}

const CONFETTI_COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--primary))",
];

// A warmer, golden palette so the level-up moment reads differently
// from the quest-completion confetti.
const LEVELUP_COLORS = [
  "hsl(45 95% 55%)",
  "hsl(38 92% 50%)",
  "hsl(51 100% 60%)",
  "hsl(var(--chart-4))",
  "hsl(var(--primary))",
];

export default function CelebrationOverlay({
  variant,
  message,
  subMessage,
  level,
  avatarAppearance,
  onDone,
}: CelebrationOverlayProps) {
  const isAll = variant === "all";
  const isLevelUp = variant === "levelup";
  const isCentered = isAll || isLevelUp;
  const reducedMotion = usePrefersReducedMotion();
  const duration = isLevelUp ? 4200 : isAll ? 3800 : 2600;

  const pieces = useMemo(() => {
    const n = isLevelUp ? 110 : isAll ? 80 : 34;
    const palette = isLevelUp ? LEVELUP_COLORS : CONFETTI_COLORS;
    const spread = isCentered ? 0.7 : 0.3;
    return Array.from({ length: n }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * spread,
      dur: 1.8 + Math.random() * 1.6,
      color: palette[i % palette.length],
      size: 6 + Math.random() * 8,
      rounded: Math.random() > 0.5,
    }));
  }, [isAll, isLevelUp, isCentered]);

  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  useEffect(() => {
    const t = setTimeout(() => onDoneRef.current(), duration);
    return () => clearTimeout(t);
  }, [duration]);

  return (
    <div
      className="fixed inset-0 z-[100] pointer-events-none overflow-hidden"
      data-testid="overlay-celebration"
    >
      {/* Confetti — omitted entirely when the user prefers reduced motion */}
      {!reducedMotion &&
        pieces.map((p) => (
          <span
            key={p.id}
            className="absolute top-0"
            style={{
              left: `${p.left}%`,
              width: p.size,
              height: p.size,
              background: p.color,
              borderRadius: p.rounded ? "9999px" : "2px",
              animation: `celebrate-confetti-fall ${p.dur}s linear ${p.delay}s forwards`,
            }}
          />
        ))}

      {isLevelUp ? (
        // The biggest moment: a golden, radiant level-up burst
        <div
          className="absolute left-1/2 top-[30%] -translate-x-1/2 -translate-y-1/2 w-[min(92vw,380px)] text-center"
          data-testid="celebration-levelup"
          style={{
            animation: reducedMotion
              ? "celebrate-fade-in 0.3s ease-out both"
              : "celebrate-pop-in 0.6s cubic-bezier(.2,.8,.2,1) both",
          }}
        >
          <div className="relative rounded-2xl border-2 border-[hsl(45_92%_55%/0.6)] bg-background/95 backdrop-blur-sm shadow-2xl px-7 py-7 flex flex-col items-center gap-3 overflow-hidden">
            <div className="relative flex items-center justify-center">
              {!reducedMotion && <span className="celebrate-rays" />}
              {!reducedMotion && <span className="celebrate-ring celebrate-ring-gold" />}
              {avatarAppearance ? (
                <AvatarDisplay
                  appearance={{
                    ...avatarAppearance,
                    emote: reducedMotion ? null : "powup",
                  }}
                  size="md"
                />
              ) : (
                <div className="w-20 h-20 rounded-full bg-[hsl(45_92%_55%/0.18)] flex items-center justify-center">
                  <ChevronsUp className="w-10 h-10 text-[hsl(45_92%_45%)]" />
                </div>
              )}
            </div>

            {level != null && (
              <div
                className="celebrate-levelup-badge inline-flex items-center gap-1.5 rounded-full bg-[hsl(45_92%_55%/0.18)] px-4 py-1 text-[hsl(38_92%_42%)] dark:text-[hsl(48_96%_62%)]"
                data-testid="badge-levelup"
              >
                <ChevronsUp className="w-4 h-4" />
                <span className="font-display font-bold tracking-wide text-sm uppercase">
                  Level Up
                </span>
              </div>
            )}

            <div>
              <p
                className="font-display font-extrabold text-2xl leading-tight"
                data-testid="text-celebration-message"
              >
                {message}
              </p>
              {subMessage && (
                <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                  {subMessage}
                </p>
              )}
            </div>
          </div>
        </div>
      ) : isAll ? (
        // Big, centered moment for clearing every quest
        <div
          className="absolute left-1/2 top-[28%] -translate-x-1/2 -translate-y-1/2 w-[min(92vw,360px)] text-center"
          style={{
            animation: reducedMotion
              ? "celebrate-fade-in 0.3s ease-out both"
              : "celebrate-pop-in 0.55s cubic-bezier(.2,.8,.2,1) both",
          }}
        >
          <div className="rounded-xl border border-primary/30 bg-background/95 backdrop-blur-sm shadow-2xl px-6 py-6 flex flex-col items-center gap-3">
            <div className="relative flex items-center justify-center">
              {!reducedMotion && <span className="celebrate-ring" />}
              {avatarAppearance ? (
                <AvatarDisplay
                  appearance={{
                    ...avatarAppearance,
                    emote: reducedMotion ? null : "victory",
                  }}
                  size="md"
                />
              ) : (
                <div className="w-20 h-20 rounded-full bg-primary/15 flex items-center justify-center">
                  <Trophy className="w-10 h-10 text-primary" />
                </div>
              )}
            </div>
            <div>
              <p
                className="font-display font-bold text-xl leading-tight"
                data-testid="text-celebration-message"
              >
                {message}
              </p>
              {subMessage && (
                <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                  {subMessage}
                </p>
              )}
            </div>
          </div>
        </div>
      ) : (
        // Compact toast for a single quest completion
        <div
          className="absolute left-1/2 top-20 w-[min(92vw,380px)]"
          style={{
            animation: reducedMotion
              ? "celebrate-fade-in-x 0.3s ease-out both"
              : "celebrate-pop-in-x 0.45s cubic-bezier(.2,.8,.2,1) both",
          }}
        >
          <div className="rounded-xl border border-primary/30 bg-background/95 backdrop-blur-sm shadow-xl px-4 py-3 flex items-center gap-3">
            <div className="shrink-0">
              {avatarAppearance ? (
                <div className="w-12 h-12 rounded-full bg-muted/40 border border-border overflow-hidden flex items-center justify-center">
                  <div style={{ marginTop: -2, marginLeft: -18, pointerEvents: "none" }}>
                    <AvatarDisplay
                      appearance={{
                        ...avatarAppearance,
                        emote: reducedMotion ? null : "celebrate",
                      }}
                      size="sm"
                    />
                  </div>
                </div>
              ) : (
                <div className="w-12 h-12 rounded-full bg-primary/15 flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-primary" />
                </div>
              )}
            </div>
            <div className="min-w-0">
              <p
                className="font-display font-bold text-base leading-tight"
                data-testid="text-celebration-message"
              >
                {message}
              </p>
              {subMessage && (
                <p className="text-sm text-muted-foreground mt-0.5 leading-relaxed truncate">
                  {subMessage}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
