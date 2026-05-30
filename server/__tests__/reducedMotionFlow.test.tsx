// Regression check for the in-app "Reduce motion" toggle.
//
// Three behaviors are easy to silently break and have no other guard:
//   1. Flipping the in-app toggle on adds the `reduce-motion` class to <html>
//      and persists the choice to localStorage (`level-up-irl-reduce-motion`),
//      and flipping it off reverses both.
//   2. CelebrationOverlay renders NO confetti pieces when reduced motion is
//      active via the in-app toggle alone (OS preference off).
//   3. The OS `prefers-reduced-motion: reduce` media query forces reduced
//      motion even when the in-app toggle is off.
//
// Unlike the SSR-only celebration test, the class toggle / persistence live in
// effects, so this test mounts the real provider with react-dom/client + act in
// a jsdom DOM. The provider reads `useAuth` (react-query), so it is wrapped in a
// QueryClientProvider; with no signed-in user the toggle stays local (no
// network), which is exactly the guest / fallback path we want to assert.
//
// Run with:  npx tsx server/__tests__/reducedMotionFlow.test.tsx

import * as React from "react";
import { createElement, act } from "react";
import { JSDOM } from "jsdom";

// Components are authored for the automatic JSX runtime (no `import React`).
// tsx lowers their JSX to `React.createElement`, which needs a React global.
(globalThis as any).React = React;

// ── jsdom DOM + controllable matchMedia ───────────────────────────────────────
const dom = new JSDOM("<!doctype html><html><head></head><body></body></html>", {
  url: "http://localhost/",
  pretendToBeVisual: true,
});
(globalThis as any).window = dom.window;
(globalThis as any).document = dom.window.document;
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

// The OS preference is whatever this flag says at render time; flip it per case.
let osReduceMatches = false;
(dom.window as any).matchMedia = (query: string) => ({
  matches: osReduceMatches && /prefers-reduced-motion:\s*reduce/.test(query),
  media: query,
  onchange: null,
  addEventListener() {},
  removeEventListener() {},
  addListener() {},
  removeListener() {},
  dispatchEvent() {
    return false;
  },
});

// Imported after globals exist; they only touch window/document at render time.
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReducedMotionProvider, useReducedMotion } from "@/hooks/use-reduced-motion";
import CelebrationOverlay from "@/components/CelebrationOverlay";

type ReducedMotionContextValue = ReturnType<typeof useReducedMotion>;

const REDUCE_MOTION_KEY = "level-up-irl-reduce-motion";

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

// Captures the live context value so a test can both read state and toggle it.
let ctxRef: ReducedMotionContextValue | null = null;
function Capture() {
  ctxRef = useReducedMotion();
  return null;
}

function htmlHasReduceMotion(): boolean {
  return document.documentElement.classList.contains("reduce-motion");
}

function confettiCount(container: Element): number {
  return container.querySelectorAll('[style*="celebrate-confetti-fall"]').length;
}

// Mount a fresh provider tree (new QueryClient, no signed-in user) and run the
// assertions, then unmount so effects clean up between cases.
async function withProviderTree(
  child: React.ReactNode,
  fn: (container: HTMLElement) => Promise<void> | void,
): Promise<void> {
  ctxRef = null;
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => {
    root.render(
      createElement(
        QueryClientProvider,
        { client: queryClient },
        createElement(ReducedMotionProvider, null, createElement(React.Fragment, null, createElement(Capture), child)),
      ),
    );
  });
  await fn(container);
  await act(async () => {
    root.unmount();
  });
  container.remove();
}

// Reset DOM/storage/OS state so each case starts from a known baseline.
function resetEnv(): void {
  window.localStorage.clear();
  document.documentElement.className = "";
  osReduceMatches = false;
}

async function main(): Promise<void> {
  console.log("\nReduce-motion toggle regression check\n");

  // ── 1. Toggling on adds the html class + persists; toggling off reverses ─────
  resetEnv();
  await withProviderTree(null, async () => {
    check(
      "starts without the reduce-motion class",
      !htmlHasReduceMotion(),
      "html should not carry reduce-motion before the toggle",
    );
    check(
      "starts with no persisted preference",
      window.localStorage.getItem(REDUCE_MOTION_KEY) !== "true",
    );

    await act(async () => {
      ctxRef!.setAppReduceMotion(true);
    });
    check("toggling on adds reduce-motion to <html>", htmlHasReduceMotion());
    check(
      "toggling on persists 'true' to localStorage",
      window.localStorage.getItem(REDUCE_MOTION_KEY) === "true",
      `got ${window.localStorage.getItem(REDUCE_MOTION_KEY)}`,
    );

    await act(async () => {
      ctxRef!.setAppReduceMotion(false);
    });
    check("toggling off removes reduce-motion from <html>", !htmlHasReduceMotion());
    check(
      "toggling off persists 'false' to localStorage",
      window.localStorage.getItem(REDUCE_MOTION_KEY) === "false",
      `got ${window.localStorage.getItem(REDUCE_MOTION_KEY)}`,
    );
  });

  // ── Sanity: confetti DOES render when motion is allowed ─────────────────────
  // Guards the confetti selector so the "no confetti" assertions can't pass
  // simply because the query is wrong.
  resetEnv();
  await withProviderTree(
    createElement(CelebrationOverlay, {
      variant: "levelup",
      message: "Level 8 reached!",
      level: 8,
      avatarAppearance: null,
      onDone: () => {},
    }),
    (container) => {
      check(
        "confetti renders when motion is allowed (selector sanity)",
        confettiCount(container) > 0,
        `expected > 0 pieces, got ${confettiCount(container)}`,
      );
    },
  );

  // ── 2. In-app toggle alone (OS off) suppresses confetti ─────────────────────
  resetEnv();
  window.localStorage.setItem(REDUCE_MOTION_KEY, "true"); // seed in-app toggle on
  osReduceMatches = false; // OS preference explicitly OFF
  await withProviderTree(
    createElement(CelebrationOverlay, {
      variant: "levelup",
      message: "Level 8 reached!",
      level: 8,
      avatarAppearance: null,
      onDone: () => {},
    }),
    (container) => {
      check(
        "in-app toggle reflects in appReduceMotion",
        ctxRef?.appReduceMotion === true,
      );
      check(
        "OS preference is genuinely off for this case",
        ctxRef?.osReduceMotion === false,
      );
      check(
        "CelebrationOverlay renders no confetti via the in-app toggle",
        confettiCount(container) === 0,
        `expected 0 pieces, got ${confettiCount(container)}`,
      );
    },
  );

  // ── 3. OS media query forces reduced motion even with the toggle off ─────────
  resetEnv();
  osReduceMatches = true; // OS prefers-reduced-motion: reduce
  await withProviderTree(
    createElement(CelebrationOverlay, {
      variant: "levelup",
      message: "Level 8 reached!",
      level: 8,
      avatarAppearance: null,
      onDone: () => {},
    }),
    (container) => {
      check("OS preference is detected", ctxRef?.osReduceMotion === true);
      check(
        "in-app toggle is off in the OS-forced case",
        ctxRef?.appReduceMotion === false,
      );
      check(
        "combined reducedMotion is true from the OS preference alone",
        ctxRef?.reducedMotion === true,
      );
      check("OS preference forces the reduce-motion html class", htmlHasReduceMotion());
      check(
        "OS preference forces confetti off",
        confettiCount(container) === 0,
        `expected 0 pieces, got ${confettiCount(container)}`,
      );
    },
  );

  console.log(`\n${passed} passed, ${failures.length} failed`);
  if (failures.length > 0) {
    console.log("Failures:\n - " + failures.join("\n - "));
    process.exit(1);
  }
  process.exit(0);
}

main();
