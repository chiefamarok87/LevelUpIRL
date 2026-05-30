// Regression check for the cross-render celebration clobber.
//
// A single quest completion is reported by TWO independent queries — today's
// completions and the user/level — which can settle in SEPARATE renders. The
// milestone evaluator advances its baseline every render, so:
//   • if the user/level query lands first, a "levelup" is emitted, then the
//     trailing completion-count bump emits a lower "all"/"quest";
//   • if the completion query lands first, an "all"/"quest" is emitted, then the
//     trailing level bump emits "levelup".
// Without a priority guard the SECOND event overwrites the first, so the
// outcome flips with query order (flaky), and a real level-up can be silently
// replaced by a plain "all quests cleared".
//
// The pure evaluateMilestone unit tests can't catch this: they take ONE
// combined snapshot per call and never see the two-render interleaving. So this
// test mounts the real useCelebrationSlot hook with react-dom/client + act in a
// jsdom DOM and drives the renders one prop-change at a time.
//
// Run with:  npx tsx server/__tests__/celebrationClobberFlow.test.tsx

import * as React from "react";
import { createElement, act } from "react";
import { JSDOM } from "jsdom";

// Components/hooks are authored for the automatic JSX runtime (no `import React`).
// tsx lowers their JSX to `React.createElement`, which needs a React global.
(globalThis as any).React = React;

const dom = new JSDOM("<!doctype html><html><head></head><body></body></html>", {
  url: "http://localhost/",
  pretendToBeVisual: true,
});
(globalThis as any).window = dom.window;
(globalThis as any).document = dom.window.document;
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

// Imported after globals exist; the hook only touches React internals.
import { createRoot } from "react-dom/client";
import { useCelebrationSlot, type CelebrationSlotInput, type ActiveCelebration } from "@/hooks/useCelebrationSlot";

// ── Tiny assertion harness (same style as the other flow tests) ───────────────
let passed = 0;
const failures: string[] = [];

function check(name: string, cond: boolean, detail = ""): void {
  if (cond) {
    passed++;
    console.log(`  ok   ${name}`);
  } else {
    failures.push(detail ? `${name} — ${detail}` : name);
    console.log(`  FAIL ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

// Live celebration captured from the hook each render, plus the dismiss handle.
let captured: ActiveCelebration | null = null;
let dismissHandle: (() => void) | null = null;

function Capture({ snap }: { snap: CelebrationSlotInput }) {
  const slot = useCelebrationSlot(snap);
  captured = slot.celebration;
  dismissHandle = slot.dismiss;
  return null;
}

// Mounts a fresh hook instance, then lets a test drive successive renders by
// calling `render(snap)` with new props (each wrapped in act to flush effects).
async function withSlot(
  initial: CelebrationSlotInput,
  fn: (render: (snap: CelebrationSlotInput) => Promise<void>) => Promise<void>,
): Promise<void> {
  captured = null;
  dismissHandle = null;
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  const render = async (snap: CelebrationSlotInput) => {
    await act(async () => {
      root.render(createElement(Capture, { snap }));
    });
  };
  await render(initial);
  await fn(render);
  await act(async () => {
    root.unmount();
  });
  container.remove();
}

const base = (over: Partial<CelebrationSlotInput>): CelebrationSlotInput => ({
  loaded: true,
  identity: "auth:test-user",
  level: 1,
  completedCount: 0,
  totalHabits: 1,
  streak: 0,
  levelTitle: "Novice",
  ...over,
});

async function main(): Promise<void> {
  console.log("\nCelebration cross-render clobber regression check\n");

  // ── 0. No overlay flashes on initial load ───────────────────────────────────
  // The first loaded pass only records the baseline; the default → real-value
  // jump must never surface a celebration.
  await withSlot(base({ loaded: false, level: 2, completedCount: 0 }), async (render) => {
    check("nothing celebrates before data is loaded", captured === null);
    await render(base({ level: 2, completedCount: 0 })); // first loaded pass = baseline
    check(
      "first loaded pass records baseline silently (no flash)",
      captured === null,
      `expected null, got ${captured?.variant}`,
    );
  });

  // ── 1. Level query lands FIRST, completion bump trails (the original bug) ─────
  await withSlot(base({ level: 1, completedCount: 0 }), async (render) => {
    await render(base({ level: 1, completedCount: 0 })); // baseline (level 1, 0 done)
    await render(base({ level: 2, completedCount: 0 })); // user/level resolves first
    check(
      "level-up shows when the level query resolves first",
      captured?.variant === "levelup",
      `expected levelup, got ${captured?.variant}`,
    );
    check("level-up message names the level", captured?.message === "Level 2 reached!");

    await render(base({ level: 2, completedCount: 1 })); // trailing completion-count bump
    check(
      "trailing 'all' does NOT clobber the level-up (forward order)",
      captured?.variant === "levelup",
      `expected levelup to survive, got ${captured?.variant}`,
    );
  });

  // ── 2. Completion query lands FIRST, level bump trails (reverse order) ───────
  await withSlot(base({ level: 1, completedCount: 0 }), async (render) => {
    await render(base({ level: 1, completedCount: 0 })); // baseline
    await render(base({ level: 1, completedCount: 1 })); // completion resolves first → all
    check(
      "completion shows 'all quests cleared' when it resolves first",
      captured?.variant === "all",
      `expected all, got ${captured?.variant}`,
    );

    await render(base({ level: 2, completedCount: 1 })); // trailing level bump
    check(
      "trailing level-up UPGRADES over the 'all' (reverse order)",
      captured?.variant === "levelup",
      `expected levelup upgrade, got ${captured?.variant}`,
    );
  });

  // ── 3. Dismiss resets priority so the next milestone can show ────────────────
  await withSlot(base({ level: 1, completedCount: 0, totalHabits: 2 }), async (render) => {
    await render(base({ level: 1, completedCount: 0, totalHabits: 2 })); // baseline
    await render(base({ level: 2, completedCount: 0, totalHabits: 2 })); // level-up
    check("level-up shows", captured?.variant === "levelup", `got ${captured?.variant}`);

    await act(async () => {
      dismissHandle!();
    });
    check("dismiss clears the overlay", captured === null);

    // A later, independent quest completion (no level change) must show again —
    // proving the priority guard was reset on dismiss, not stuck at "levelup".
    await render(base({ level: 2, completedCount: 1, totalHabits: 2 }));
    check(
      "a later quest completion shows after dismiss",
      captured?.variant === "quest",
      `expected quest, got ${captured?.variant}`,
    );
  });

  console.log(`\n${passed} passed, ${failures.length} failed`);
  if (failures.length > 0) {
    console.log("Failures:\n - " + failures.join("\n - "));
    process.exit(1);
  }
  process.exit(0);
}

main();
