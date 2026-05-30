import { useEffect, useMemo, useRef, useState } from "react";
import { Sparkles, Trophy } from "lucide-react";
import AvatarDisplay from "@/components/AvatarDisplay";
import { type AvatarAppearance } from "@shared/avatarCatalog";

interface CelebrationOverlayProps {
  variant: "quest" | "all";
  message: string;
  subMessage?: string;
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

export default function CelebrationOverlay({
  variant,
  message,
  subMessage,
  avatarAppearance,
  onDone,
}: CelebrationOverlayProps) {
  const isAll = variant === "all";
  const reducedMotion = usePrefersReducedMotion();
  const duration = isAll ? 3800 : 2600;

  const pieces = useMemo(() => {
    const n = isAll ? 80 : 34;
    return Array.from({ length: n }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * (isAll ? 0.7 : 0.3),
      dur: 1.8 + Math.random() * 1.6,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      size: 6 + Math.random() * 8,
      rounded: Math.random() > 0.5,
    }));
  }, [isAll]);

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

      {isAll ? (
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
