// Regression check for the level-up / quest-completion celebration.
//
// The celebration is purely client-state driven, so two things must hold and
// are easy to regress:
//   1. The decision logic (shared/pure, in client/src/lib/celebrationLogic.ts):
//      it must NOT fire on the initial data-load jump, MUST fire on a genuine
//      level increase, and a level-up MUST win over a simultaneous quest
//      completion.
//   2. The presentation (CelebrationOverlay) must map the "levelup" decision to
//      the expected test ids and "Level N reached!" message.
//
// Run with:  npx tsx server/__tests__/celebrationFlow.test.tsx

import * as React from "react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";

// The client components (CelebrationOverlay, ReducedMotionProvider) are authored
// for the automatic JSX runtime and have no `import React`. When transpiled by
// tsx the JSX lowers to the classic `React.createElement`, which needs a `React`
// global at render time. Provide it so SSR rendering works in this Node test.
(globalThis as any).React = React;
import {
  evaluateMilestone,
  initialBaseline,
  type MilestoneBaseline,
  type MilestoneSnapshot,
} from "@/lib/celebrationLogic";
import CelebrationOverlay from "@/components/CelebrationOverlay";
import { ReducedMotionProvider } from "@/hooks/use-reduced-motion";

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

// Default snapshot fields; override per-case.
function snap(over: Partial<MilestoneSnapshot>): MilestoneSnapshot {
  return {
    loaded: true,
    level: 1,
    completedCount: 0,
    totalHabits: 3,
    streak: 0,
    levelTitle: "Beginner Grinder",
    ...over,
  };
}

function renderOverlay(props: {
  variant: "quest" | "all" | "levelup";
  message: string;
  level?: number;
}): string {
  return renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client: queryClient },
      createElement(
        ReducedMotionProvider,
        null,
        createElement(CelebrationOverlay, {
          variant: props.variant,
          message: props.message,
          level: props.level,
          avatarAppearance: null,
          onDone: () => {},
        }),
      ),
    ),
  );
}

function main(): void {
  console.log("\nLevel-up celebration regression check\n");

  // ── 1. Decision logic ───────────────────────────────────────────────────────

  // No celebration before data has loaded.
  {
    const base = initialBaseline(1, 0);
    const r = evaluateMilestone(base, snap({ loaded: false, level: 5 }));
    check("no celebration while data is still loading", r.celebration === null);
    check("baseline stays un-ready until loaded", r.baseline.ready === false);
  }

  // No celebration on the initial load jump (default level 1 → real level 7).
  // The first loaded pass only records the baseline.
  let loaded: MilestoneBaseline;
  {
    const base = initialBaseline(1, 0);
    const r = evaluateMilestone(base, snap({ level: 7, completedCount: 2 }));
    loaded = r.baseline;
    check("no celebration on initial page load", r.celebration === null, "data-load jump must not fire");
    check("baseline records loaded level", loaded.ready && loaded.prevLevel === 7 && loaded.prevCompleted === 2);
  }

  // A genuine level increase after load fires the level-up overlay.
  {
    const r = evaluateMilestone(loaded, snap({ level: 8, completedCount: 2, levelTitle: "Focused Player" }));
    check("level increase fires a celebration", r.celebration !== null);
    check("variant is levelup", r.celebration?.variant === "levelup", `got ${r.celebration?.variant}`);
    check("message is 'Level 8 reached!'", r.celebration?.message === "Level 8 reached!", `got ${r.celebration?.message}`);
    check("level field carries the new level", r.celebration?.level === 8, `got ${r.celebration?.level}`);
  }

  // No re-fire when nothing changes on the next pass.
  {
    const after = evaluateMilestone(loaded, snap({ level: 8, completedCount: 2 })).baseline;
    const r = evaluateMilestone(after, snap({ level: 8, completedCount: 2 }));
    check("no celebration when level/quests are unchanged", r.celebration === null);
  }

  // A quest-count increase (no level change) fires a quest celebration.
  {
    const r = evaluateMilestone(loaded, snap({ level: 7, completedCount: 3, totalHabits: 5 }));
    check("quest completion fires", r.celebration !== null);
    check("variant is quest (not all, more quests remain)", r.celebration?.variant === "quest", `got ${r.celebration?.variant}`);
  }

  // Completing the final quest fires the "all" variant.
  {
    const r = evaluateMilestone(loaded, snap({ level: 7, completedCount: 3, totalHabits: 3 }));
    check("clearing every quest fires the 'all' variant", r.celebration?.variant === "all", `got ${r.celebration?.variant}`);
  }

  // Priority: when a completion BOTH crosses a level AND clears quests, level-up wins.
  {
    const r = evaluateMilestone(loaded, snap({ level: 8, completedCount: 3, totalHabits: 3, levelTitle: "Focused Player" }));
    check("level-up wins over a simultaneous quest completion", r.celebration?.variant === "levelup", `got ${r.celebration?.variant}`);
    check("priority case shows 'Level 8 reached!'", r.celebration?.message === "Level 8 reached!", `got ${r.celebration?.message}`);
  }

  // ── 2. Presentation: the levelup decision renders the expected overlay ───────
  {
    const html = renderOverlay({ variant: "levelup", message: "Level 8 reached!", level: 8 });
    check('levelup overlay has data-testid="celebration-levelup"', html.includes('data-testid="celebration-levelup"'));
    check('levelup overlay has data-testid="badge-levelup"', html.includes('data-testid="badge-levelup"'));
    check('levelup overlay has data-testid="text-celebration-message"', html.includes('data-testid="text-celebration-message"'));
    check("levelup overlay shows the 'Level 8 reached!' message", html.includes("Level 8 reached!"));
  }

  // A quest overlay must NOT show the level-up markup.
  {
    const html = renderOverlay({ variant: "quest", message: "Quest complete!" });
    check("quest overlay does not render the levelup testid", !html.includes('data-testid="celebration-levelup"'));
    check("quest overlay does not render the levelup badge", !html.includes('data-testid="badge-levelup"'));
  }

  console.log(`\n${passed} passed, ${failures.length} failed`);
  if (failures.length > 0) {
    console.log("Failures:\n - " + failures.join("\n - "));
    process.exit(1);
  }
  process.exit(0);
}

main();
