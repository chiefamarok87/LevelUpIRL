import { Link } from "wouter";
import {
  Play, Star, ArrowRight, ArrowLeft, Dumbbell, Salad, Brain,
  CalendarCheck, BadgeCheck, Phone, ClipboardList, TrendingUp,
} from "lucide-react";
import heroImg from "@assets/generated_images/rachel_hero.png";
import portraitImg from "@assets/generated_images/rachel_portrait.png";
import transform1 from "@assets/generated_images/transform_1.png";
import transform2 from "@assets/generated_images/transform_2.png";
import transform3 from "@assets/generated_images/transform_3.png";
import client1 from "@assets/generated_images/client_1.png";
import client2 from "@assets/generated_images/client_2.png";
import client3 from "@assets/generated_images/client_3.png";
import client4 from "@assets/generated_images/client_4.png";

const GOLD = "#C9A24B";
const GOLD_LIGHT = "#E4C97E";
const serif = { fontFamily: '"Playfair Display", serif' } as const;
const script = { fontFamily: '"Great Vibes", cursive' } as const;

const NAV = ["About", "Coaching", "Programs", "Success Stories", "Resources"];

const CREDENTIALS = [
  "NASM Certified",
  "Precision Nutrition Level 1",
  "Women's Fitness Specialist",
  "10+ Years Experience",
];

const FEATURED = [
  { name: "Women's Health", style: { fontFamily: '"Playfair Display", serif', fontWeight: 700 } },
  { name: "Oxygen", style: { fontFamily: '"Great Vibes", cursive', fontSize: "1.5rem" } },
  { name: "Forbes", style: { fontFamily: '"Playfair Display", serif', fontWeight: 900, letterSpacing: "0.05em" } },
  { name: "mindbodygreen", style: { fontFamily: '"Inter", sans-serif', fontWeight: 300, letterSpacing: "0.1em" } },
  { name: "Fit Pregnancy", style: { fontFamily: '"Playfair Display", serif', fontStyle: "italic", fontWeight: 500 } },
  { name: "Shape", style: { fontFamily: '"Inter", sans-serif', fontWeight: 700, letterSpacing: "0.25em" } },
];

const APPROACH = [
  { icon: Dumbbell, title: "Custom Training", desc: "Programs built around your body, goals, and schedule." },
  { icon: Salad, title: "Nutrition Guidance", desc: "Sustainable eating that fuels strength, not restriction." },
  { icon: Brain, title: "Mindset Coaching", desc: "Build the confidence and habits that actually last." },
  { icon: CalendarCheck, title: "Accountability", desc: "Weekly check-ins that keep you showing up for yourself." },
];

const STORIES = [
  { img: transform1, result: "−24 LBS in 16 weeks", quote: "I finally feel at home in my own body.", name: "Maya" },
  { img: transform2, result: "+18 LBS of muscle", quote: "Stronger than I've ever been in my life.", name: "Elena" },
  { img: transform3, result: "−20% body fat in 14 weeks", quote: "Rachel changed how I see myself.", name: "Priya" },
];

const BENEFITS = [
  { icon: Phone, title: "1:1 Strategy Call" },
  { icon: ClipboardList, title: "Personalized Plan" },
  { icon: TrendingUp, title: "Start Your Transformation" },
];

const CLIENTS = [client1, client2, client3, client4];

function GoldButton({ children, className = "", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 px-7 py-3 text-sm font-semibold uppercase tracking-widest text-black transition-transform duration-200 hover:scale-[1.02] active:scale-[0.99] ${className}`}
      style={{ background: `linear-gradient(135deg, ${GOLD_LIGHT}, ${GOLD})` }}
    >
      {children}
    </button>
  );
}

function OutlineButton({ children, className = "", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 px-7 py-3 text-sm font-semibold uppercase tracking-widest transition-transform duration-200 hover:scale-[1.02] active:scale-[0.99] ${className}`}
      style={{ color: GOLD_LIGHT, border: `1px solid ${GOLD}80` }}
    >
      {children}
    </button>
  );
}

export default function Fitness() {
  return (
    <div className="min-h-screen bg-black text-neutral-200" style={{ fontFamily: '"Inter", sans-serif' }} data-testid="page-fitness">
      {/* ── Header ───────────────────────────────── */}
      <header className="sticky top-0 z-50 border-b border-white/10 bg-black/85 backdrop-blur-lg">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 md:px-8">
          <div className="flex items-center gap-3">
            <Link href="/">
              <button
                className="flex items-center gap-1.5 text-xs uppercase tracking-widest text-neutral-500 transition-colors hover:text-neutral-300"
                data-testid="link-back-app"
                title="Back to Level Up IRL"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            </Link>
            <div
              className="flex h-9 w-9 items-center justify-center rounded-sm text-sm font-bold text-black"
              style={{ background: `linear-gradient(135deg, ${GOLD_LIGHT}, ${GOLD})`, ...serif }}
            >
              RJ
            </div>
            <span className="text-xs font-medium uppercase tracking-[0.2em] text-neutral-300 sm:text-sm">
              Rachel Jones <span className="text-neutral-600">—</span> Fitness Coach
            </span>
          </div>

          <nav className="hidden items-center gap-7 lg:flex">
            {NAV.map((item) => (
              <a
                key={item}
                href="#"
                onClick={(e) => e.preventDefault()}
                className="text-xs uppercase tracking-widest text-neutral-400 transition-colors hover:text-[color:var(--gold)]"
                style={{ ["--gold" as string]: GOLD_LIGHT }}
                data-testid={`nav-${item.toLowerCase().replace(/\s+/g, "-")}`}
              >
                {item}
              </a>
            ))}
          </nav>

          <GoldButton className="hidden rounded-sm md:inline-flex" data-testid="button-book-header">
            Book a Free Consultation
          </GoldButton>
        </div>
      </header>

      {/* ── Hero ─────────────────────────────────── */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-5 py-16 md:px-8 lg:grid-cols-2 lg:gap-6 lg:py-24">
          {/* Left copy */}
          <div className="relative z-10 max-w-xl">
            <h1 className="text-5xl font-black leading-[0.95] tracking-tight text-white sm:text-6xl lg:text-7xl" style={serif} data-testid="text-hero-headline">
              STRONGER BODY.<br />
              CONFIDENT MIND.<br />
              <span style={{ color: GOLD }}>UNSTOPPABLE YOU.</span>
            </h1>
            <p className="mt-6 text-base text-neutral-400 sm:text-lg">
              Personalized coaching. Proven strategies. Real results that last.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <GoldButton className="rounded-sm" data-testid="button-work-with-rachel">
                Work With Rachel
              </GoldButton>
              <OutlineButton className="rounded-sm backdrop-blur-sm" data-testid="button-watch-story">
                <Play className="h-4 w-4" /> Watch Rachel's Story
              </OutlineButton>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-4">
              <div className="flex -space-x-3">
                {CLIENTS.map((src, i) => (
                  <img
                    key={i}
                    src={src}
                    alt=""
                    className="h-11 w-11 rounded-full border-2 border-black object-cover"
                    data-testid={`img-client-${i}`}
                  />
                ))}
              </div>
              <div>
                <div className="flex gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-4 w-4" style={{ color: GOLD }} fill={GOLD} />
                  ))}
                </div>
                <p className="mt-1 text-xs uppercase tracking-wider text-neutral-400">
                  Trusted by 500+ women worldwide
                </p>
              </div>
            </div>
          </div>

          {/* Right image */}
          <div className="relative">
            <div
              className="relative overflow-hidden rounded-sm"
              style={{ boxShadow: `0 30px 80px -20px ${GOLD}40` }}
            >
              <img src={heroImg} alt="Rachel Jones, fitness coach" className="h-full w-full object-cover" data-testid="img-hero" />
              <div className="absolute inset-0" style={{ background: "linear-gradient(to right, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.1) 45%, rgba(0,0,0,0) 100%)" }} />
              <div className="absolute bottom-0 left-0 right-0 h-1/3" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.9), transparent)" }} />

              {/* Name + credentials overlay */}
              <div className="absolute bottom-6 right-6 max-w-[16rem] text-right">
                <p className="leading-none" style={{ ...script, color: GOLD_LIGHT, fontSize: "3.25rem" }}>
                  Rachel Jones
                </p>
                <p className="mt-1 text-[0.65rem] font-semibold uppercase tracking-[0.3em] text-neutral-300">
                  Certified Fitness Coach
                </p>
                <ul className="mt-4 space-y-1.5">
                  {CREDENTIALS.map((c) => (
                    <li key={c} className="flex items-center justify-end gap-2 text-xs text-neutral-200">
                      <span>{c}</span>
                      <BadgeCheck className="h-3.5 w-3.5 shrink-0" style={{ color: GOLD }} />
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Featured In ──────────────────────────── */}
      <section className="border-y border-white/10 bg-neutral-950/60">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-10 gap-y-4 px-5 py-7 md:px-8">
          <span className="text-[0.65rem] uppercase tracking-[0.3em] text-neutral-600">Featured In</span>
          {FEATURED.map((f) => (
            <span key={f.name} className="text-lg text-neutral-400" style={f.style} data-testid={`logo-${f.name.toLowerCase().replace(/[^a-z]/g, "")}`}>
              {f.name}
            </span>
          ))}
        </div>
      </section>

      {/* ── Holistic Approach ────────────────────── */}
      <section className="mx-auto max-w-7xl px-5 py-20 md:px-8 lg:py-28">
        <h2 className="text-center text-4xl font-bold tracking-tight text-white sm:text-5xl" style={serif}>
          A Holistic Approach. <span style={{ color: GOLD }}>Real Results.</span>
        </h2>
        <div className="mt-14 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {APPROACH.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="text-center sm:text-left" data-testid={`card-approach-${title.toLowerCase().replace(/\s+/g, "-")}`}>
              <div
                className="mx-auto flex h-14 w-14 items-center justify-center rounded-sm sm:mx-0"
                style={{ border: `1px solid ${GOLD}55`, background: `${GOLD}12` }}
              >
                <Icon className="h-6 w-6" style={{ color: GOLD }} />
              </div>
              <h3 className="mt-5 text-lg font-semibold text-white" style={serif}>{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-neutral-400">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Success Stories ──────────────────────── */}
      <section className="border-t border-white/10 bg-neutral-950/60">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-5 py-20 md:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-10 lg:py-28">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <h2 className="text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl" style={serif}>
              Stronger on the Outside. <span style={{ color: GOLD }}>Stronger on the Inside.</span>
            </h2>
            <OutlineButton className="mt-8 rounded-sm" data-testid="button-more-stories">
              See More Success Stories <ArrowRight className="h-4 w-4" />
            </OutlineButton>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            {STORIES.map((s) => (
              <figure key={s.name} className="group" data-testid={`card-story-${s.name.toLowerCase()}`}>
                <div className="relative overflow-hidden rounded-sm" style={{ border: `1px solid ${GOLD}30` }}>
                  <img src={s.img} alt={`${s.name}'s transformation`} className="aspect-[3/4] w-full object-cover" />
                  <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.85), transparent 55%)" }} />
                </div>
                <figcaption className="mt-4">
                  <p className="text-xl font-bold" style={{ ...serif, color: GOLD }}>{s.result}</p>
                  <p className="mt-2 text-sm italic leading-relaxed text-neutral-300">&ldquo;{s.quote}&rdquo;</p>
                  <p className="mt-2 text-xs font-semibold uppercase tracking-widest text-neutral-500">{s.name}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA ────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-5 py-20 md:px-8 lg:py-28">
        <div
          className="grid grid-cols-1 overflow-hidden rounded-sm md:grid-cols-3"
          style={{ border: `1px solid ${GOLD}40`, background: "linear-gradient(135deg, #0c0a06, #000000)" }}
        >
          {/* Portrait */}
          <div className="relative min-h-[20rem] md:min-h-full">
            <img src={portraitImg} alt="Rachel Jones" className="h-full w-full object-cover" data-testid="img-cta-portrait" />
            <div className="absolute inset-0" style={{ background: "linear-gradient(to right, transparent, rgba(0,0,0,0.6))" }} />
          </div>

          {/* Headline + CTA */}
          <div className="flex flex-col justify-center gap-6 p-8 text-center md:p-10">
            <h2 className="text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl" style={serif}>
              You Don't Need More Motivation. You Need the <span style={{ color: GOLD }}>Right Plan.</span>
            </h2>
            <div>
              <GoldButton className="rounded-sm" data-testid="button-book-cta">
                Book Your Free Consultation
              </GoldButton>
            </div>
          </div>

          {/* Benefits */}
          <div className="flex flex-col justify-center gap-6 border-t border-white/10 p-8 md:border-l md:border-t-0 md:p-10">
            {BENEFITS.map(({ icon: Icon, title }) => (
              <div key={title} className="flex items-center gap-4" data-testid={`benefit-${title.toLowerCase().replace(/[^a-z]+/g, "-")}`}>
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm"
                  style={{ border: `1px solid ${GOLD}55`, background: `${GOLD}12` }}
                >
                  <Icon className="h-5 w-5" style={{ color: GOLD }} />
                </div>
                <span className="text-sm font-medium text-neutral-200">{title}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Footer ───────────────────────────────── */}
      <footer className="border-t border-white/10 py-8 text-center">
        <p className="text-xs uppercase tracking-[0.25em] text-neutral-600">
          Rachel Jones <span className="text-neutral-700">—</span> Fitness Coach
        </p>
      </footer>
    </div>
  );
}
