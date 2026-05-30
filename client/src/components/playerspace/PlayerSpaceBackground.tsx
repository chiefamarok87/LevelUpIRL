import { useMemo } from "react";

interface Particle {
  id: number;
  left: number;
  top: number;
  delay: number;
  dur: number;
  size: number;
}

function useParticles(count: number): Particle[] {
  return useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        top: Math.random() * 100,
        delay: -Math.random() * 12,
        dur: 5 + Math.random() * 9,
        size: 0.5 + Math.random() * 1,
      })),
    [count],
  );
}

function Stars({ count = 40 }: { count?: number }) {
  const stars = useParticles(count);
  return (
    <>
      {stars.map((s) => (
        <span
          key={s.id}
          className="absolute rounded-full bg-white"
          style={{
            left: `${s.left}%`,
            top: `${s.top * 0.7}%`,
            width: `${s.size * 2.5}px`,
            height: `${s.size * 2.5}px`,
            animation: `ps-twinkle ${2 + s.dur * 0.3}s ease-in-out ${s.delay}s infinite`,
          }}
        />
      ))}
    </>
  );
}

function Falling({
  count,
  className,
  color,
  rounded,
}: {
  count: number;
  className?: string;
  color: string;
  rounded?: boolean;
}) {
  const items = useParticles(count);
  return (
    <>
      {items.map((p) => (
        <span
          key={p.id}
          className={`absolute ${rounded ? "rounded-full" : "rounded-sm"} ${className ?? ""}`}
          style={{
            left: `${p.left}%`,
            top: "-5%",
            width: `${p.size * 8}px`,
            height: `${p.size * 8}px`,
            background: color,
            animation: `ps-fall ${p.dur}s linear ${p.delay}s infinite`,
          }}
        />
      ))}
    </>
  );
}

function Rain({ count = 60 }: { count?: number }) {
  const items = useParticles(count);
  return (
    <>
      {items.map((p) => (
        <span
          key={p.id}
          className="absolute"
          style={{
            left: `${p.left}%`,
            top: "-12%",
            width: "1px",
            height: `${14 + p.size * 18}px`,
            background: "linear-gradient(to bottom, transparent, hsl(190 90% 70% / 0.5))",
            animation: `ps-rain ${0.6 + p.dur * 0.08}s linear ${p.delay}s infinite`,
          }}
        />
      ))}
    </>
  );
}

function Embers({ count = 36 }: { count?: number }) {
  const items = useParticles(count);
  return (
    <>
      {items.map((p) => (
        <span
          key={p.id}
          className="absolute rounded-full"
          style={{
            left: `${p.left}%`,
            bottom: "-5%",
            width: `${p.size * 5}px`,
            height: `${p.size * 5}px`,
            background: "hsl(28 100% 60%)",
            boxShadow: "0 0 8px hsl(20 100% 55% / 0.9)",
            animation: `ps-rise ${p.dur}s ease-out ${p.delay}s infinite`,
          }}
        />
      ))}
    </>
  );
}

function Scene({ id }: { id: string }) {
  switch (id) {
    case "retro-pixel":
      return (
        <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, hsl(205 70% 55%), hsl(210 55% 35%))" }}>
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                "linear-gradient(hsl(0 0% 100% / .25) 1px, transparent 1px), linear-gradient(90deg, hsl(0 0% 100% / .25) 1px, transparent 1px)",
              backgroundSize: "32px 32px",
            }}
          />
          <div className="absolute left-[12%] top-[18%] h-10 w-28 bg-white/80" style={{ boxShadow: "24px 0 0 white, 12px -12px 0 white" }} />
          <div className="absolute right-[14%] top-[30%] h-8 w-20 bg-white/70" style={{ boxShadow: "18px 0 0 hsl(0 0% 100% / .7)" }} />
          <div className="absolute bottom-0 left-0 right-0 h-[22%]" style={{ background: "hsl(120 45% 38%)" }} />
        </div>
      );

    case "forest-temple":
      return (
        <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, hsl(150 45% 22%), hsl(155 50% 10%))" }}>
          {[15, 38, 62, 85].map((x, i) => (
            <div key={i} className="absolute bottom-0 w-10" style={{ left: `${x}%`, height: `${60 + i * 8}%`, background: "hsl(150 30% 8% / .8)" }} />
          ))}
          <div className="absolute inset-0 opacity-30" style={{ background: "linear-gradient(120deg, transparent 40%, hsl(80 80% 70% / .35) 50%, transparent 60%)" }} />
          <Falling count={18} color="hsl(95 55% 50%)" rounded />
        </div>
      );

    case "beach-resort":
      return (
        <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, hsl(200 85% 70%), hsl(195 80% 55%) 55%, hsl(205 70% 45%))" }}>
          <div className="absolute right-[16%] top-[14%] h-24 w-24 rounded-full ps-animate-float" style={{ background: "radial-gradient(circle, hsl(48 100% 80%), hsl(42 100% 60%))", boxShadow: "0 0 60px hsl(45 100% 65% / .8)" }} />
          <div className="absolute bottom-0 left-0 right-0 h-[30%]" style={{ background: "linear-gradient(to bottom, hsl(195 75% 45%), hsl(205 80% 30%))" }} />
          {[0, 1, 2].map((i) => (
            <div key={i} className="absolute left-0 right-0 h-[3px] bg-white/40" style={{ bottom: `${10 + i * 7}%`, animation: `ps-drift ${6 + i * 2}s linear infinite` }} />
          ))}
        </div>
      );

    case "neon-arcade":
      return (
        <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, hsl(265 60% 18%), hsl(280 70% 8%))" }}>
          <Stars count={30} />
          <div className="absolute left-1/2 top-[18%] h-28 w-28 -translate-x-1/2 rounded-full" style={{ background: "linear-gradient(to bottom, hsl(330 100% 60%), hsl(45 100% 60%))", boxShadow: "0 0 80px hsl(320 100% 55% / .7)" }} />
          <div
            className="absolute bottom-0 left-0 right-0 h-[45%] opacity-70"
            style={{
              backgroundImage:
                "linear-gradient(hsl(320 100% 65% / .6) 2px, transparent 2px), linear-gradient(90deg, hsl(320 100% 65% / .5) 2px, transparent 2px)",
              backgroundSize: "60px 40px",
              transform: "perspective(300px) rotateX(60deg)",
              transformOrigin: "bottom",
            }}
          />
        </div>
      );

    case "mountain-cabin":
      return (
        <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, hsl(225 45% 18%), hsl(220 40% 30%))" }}>
          <Stars count={24} />
          <div className="absolute bottom-[20%] left-0 right-0 h-[40%]" style={{ background: "hsl(220 25% 22%)", clipPath: "polygon(0 100%, 18% 30%, 35% 70%, 55% 10%, 75% 60%, 100% 25%, 100% 100%)" }} />
          <div className="absolute bottom-0 left-0 right-0 h-[22%]" style={{ background: "hsl(0 0% 96%)" }} />
          <div className="absolute bottom-[16%] right-[20%] h-8 w-10" style={{ background: "hsl(40 90% 60% / .9)", boxShadow: "0 0 24px hsl(40 90% 60% / .8)" }} />
          <Falling count={40} color="white" rounded />
        </div>
      );

    case "cyberpunk-city":
      return (
        <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, hsl(280 50% 14%), hsl(230 60% 8%))" }}>
          {[8, 22, 34, 50, 64, 78, 90].map((x, i) => {
            const h = 30 + ((i * 37) % 45);
            return (
              <div key={i} className="absolute bottom-0" style={{ left: `${x}%`, width: "8%", height: `${h}%`, background: "hsl(250 40% 10%)" }}>
                {Array.from({ length: 6 }).map((_, j) => (
                  <span key={j} className="absolute h-1.5 w-1.5" style={{ left: `${20 + (j % 2) * 40}%`, top: `${15 + j * 14}%`, background: j % 3 === 0 ? "hsl(320 100% 65%)" : "hsl(190 100% 60%)", boxShadow: "0 0 6px currentColor", color: j % 3 === 0 ? "hsl(320 100% 65%)" : "hsl(190 100% 60%)" }} />
                ))}
              </div>
            );
          })}
          <Rain count={70} />
        </div>
      );

    case "samurai-garden":
      return (
        <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, hsl(20 70% 60%), hsl(345 50% 45%) 60%, hsl(330 40% 30%))" }}>
          <div className="absolute right-[18%] top-[16%] h-20 w-20 rounded-full" style={{ background: "hsl(40 100% 85% / .9)", boxShadow: "0 0 50px hsl(35 100% 75% / .7)" }} />
          <div className="absolute bottom-[18%] left-1/2 h-[42%] w-[34%] -translate-x-1/2">
            <div className="absolute top-0 left-0 right-0 h-3" style={{ background: "hsl(0 60% 22%)" }} />
            <div className="absolute top-4 left-[-6%] right-[-6%] h-3" style={{ background: "hsl(0 60% 22%)" }} />
            <div className="absolute top-0 bottom-0 left-[12%] w-3" style={{ background: "hsl(0 60% 22%)" }} />
            <div className="absolute top-0 bottom-0 right-[12%] w-3" style={{ background: "hsl(0 60% 22%)" }} />
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-[18%]" style={{ background: "hsl(150 25% 28%)" }} />
          <Falling count={26} color="hsl(330 80% 75%)" rounded />
        </div>
      );

    case "space-station":
      return (
        <div className="absolute inset-0" style={{ background: "radial-gradient(circle at 70% 30%, hsl(250 50% 20%), hsl(245 60% 6%))" }}>
          <Stars count={50} />
          <div className="absolute left-[8%] bottom-[10%] h-44 w-44 rounded-full ps-animate-float" style={{ background: "radial-gradient(circle at 35% 30%, hsl(200 80% 60%), hsl(220 70% 30%) 60%, hsl(240 60% 15%))", boxShadow: "0 0 60px hsl(210 80% 50% / .5)" }} />
          <div className="absolute left-[2%] bottom-[6%] h-52 w-56 rounded-full border-2 border-white/15" style={{ transform: "rotate(-20deg)" }} />
        </div>
      );

    case "fantasy-castle":
      return (
        <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, hsl(255 50% 20%), hsl(265 55% 10%))" }}>
          <Stars count={40} />
          <div className="absolute left-[16%] top-[14%] h-20 w-20 rounded-full" style={{ background: "radial-gradient(circle, hsl(50 30% 95%), hsl(45 25% 80%))", boxShadow: "0 0 50px hsl(50 60% 85% / .6)" }} />
          <div className="absolute bottom-0 left-0 right-0 h-[40%]" style={{ background: "hsl(260 35% 12%)", clipPath: "polygon(0 100%, 0 45%, 8% 45%, 8% 25%, 14% 25%, 14% 45%, 30% 45%, 30% 15%, 40% 15%, 40% 45%, 60% 45%, 60% 15%, 70% 15%, 70% 45%, 86% 45%, 86% 25%, 92% 25%, 92% 45%, 100% 45%, 100% 100%)" }} />
        </div>
      );

    case "dragon-lair":
      return (
        <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, hsl(0 50% 12%), hsl(15 70% 8%))" }}>
          <div className="absolute bottom-0 left-0 right-0 h-[30%]" style={{ background: "linear-gradient(to top, hsl(25 100% 55% / .9), hsl(10 90% 40% / .2) 70%, transparent)", animation: "ps-glowpulse 4s ease-in-out infinite" }} />
          <Embers count={40} />
        </div>
      );

    case "gamer-bedroom":
    default:
      return (
        <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, hsl(230 35% 16%), hsl(235 40% 8%))" }}>
          <div className="absolute inset-x-0 top-0 h-1.5" style={{ background: "linear-gradient(90deg, hsl(0 90% 60%), hsl(60 90% 60%), hsl(140 90% 55%), hsl(200 90% 60%), hsl(280 90% 65%), hsl(330 90% 60%))", backgroundSize: "200% 100%", animation: "ps-drift 8s linear infinite" }} />
          <div className="absolute left-1/2 top-[12%] h-48 w-[55%] -translate-x-1/2 rounded-md" style={{ background: "radial-gradient(ellipse at center, hsl(265 85% 60% / .35), transparent 70%)" }} />
          <div className="absolute left-[8%] top-[26%] h-24 w-32 rounded-sm border border-white/10" style={{ background: "hsl(200 60% 30% / .5)", boxShadow: "0 0 40px hsl(200 80% 50% / .4)" }} />
          <div className="absolute right-[8%] top-[24%] h-28 w-36 rounded-sm border border-white/10" style={{ background: "hsl(280 60% 35% / .5)", boxShadow: "0 0 40px hsl(280 80% 55% / .4)" }} />
          <div className="absolute bottom-0 left-0 right-0 h-[18%]" style={{ background: "hsl(235 45% 6%)" }} />
        </div>
      );
  }
}

export default function PlayerSpaceBackground({ backgroundId }: { backgroundId: string }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <Scene id={backgroundId} />
      {/* legibility wash */}
      <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, hsl(240 30% 4% / .55), hsl(240 30% 4% / .25) 30%, hsl(240 30% 4% / .45))" }} />
    </div>
  );
}
