// Pure milestone-celebration decision logic, shared by Home and PlayerSpace.
//
// Both pages celebrate two kinds of progression milestone — completing quests
// and crossing into a new level — using a single celebration "slot". The rules
// are subtle and easy to regress, so they live here as a pure function that can
// be unit-tested without a browser:
//
//   1. Nothing fires until the underlying data has loaded.
//   2. The first loaded pass only records a baseline — the default → real-value
//      jump on load must never look like a milestone.
//   3. A genuine level increase celebrates with the "levelup" variant.
//   4. A genuine quest-count increase celebrates with "quest" (or "all" when
//      every quest is done).
//   5. When a single change crosses a level AND completes a quest at once, the
//      level-up wins — it is the bigger reward.

export type CelebrationVariant = "quest" | "all" | "levelup";

export interface CelebrationEvent {
  variant: CelebrationVariant;
  message: string;
  subMessage?: string;
  level?: number;
}

/** Baseline the evaluator carries between renders (held in a ref by callers). */
export interface MilestoneBaseline {
  /** Becomes true once the first loaded pass has recorded the baseline. */
  ready: boolean;
  prevLevel: number;
  prevCompleted: number;
}

/** The current snapshot of progression state at evaluation time. */
export interface MilestoneSnapshot {
  /** True once both user data and today's completions have loaded. */
  loaded: boolean;
  level: number;
  completedCount: number;
  totalHabits: number;
  streak: number;
  /** Resolved title for the (possibly new) level, used in the sub-message. */
  levelTitle: string;
}

export function initialBaseline(
  level: number,
  completedCount: number,
): MilestoneBaseline {
  return { ready: false, prevLevel: level, prevCompleted: completedCount };
}

export function questSubMessage(allDone: boolean, streak: number): string {
  if (allDone) return "Legendary work today — you've earned your rest.";
  return streak >= 3
    ? `${streak}-day streak burning bright. Keep going!`
    : "Nice momentum — keep it rolling.";
}

// Evaluate the next milestone celebration. Mutates nothing: returns the updated
// baseline to store plus an optional celebration to show.
export function evaluateMilestone(
  baseline: MilestoneBaseline,
  snap: MilestoneSnapshot,
): { baseline: MilestoneBaseline; celebration: CelebrationEvent | null } {
  // (1) Wait for real data before doing anything.
  if (!snap.loaded) {
    return { baseline, celebration: null };
  }

  // (2) First loaded pass only records the baseline — never celebrates the
  // initial default → real-value jump.
  if (!baseline.ready) {
    return {
      baseline: {
        ready: true,
        prevLevel: snap.level,
        prevCompleted: snap.completedCount,
      },
      celebration: null,
    };
  }

  const leveledUp = snap.level > baseline.prevLevel;
  const questAdvanced = snap.completedCount > baseline.prevCompleted;
  const nextBaseline: MilestoneBaseline = {
    ready: true,
    prevLevel: snap.level,
    prevCompleted: snap.completedCount,
  };

  // (3) + (5) A level-up always wins over a simultaneous quest completion.
  if (leveledUp) {
    return {
      baseline: nextBaseline,
      celebration: {
        variant: "levelup",
        level: snap.level,
        message: `Level ${snap.level} reached!`,
        subMessage: `You're now a ${snap.levelTitle}.`,
      },
    };
  }

  // (4) Otherwise, a quest-count increase celebrates a completion.
  if (questAdvanced) {
    const allDone = snap.totalHabits > 0 && snap.completedCount >= snap.totalHabits;
    return {
      baseline: nextBaseline,
      celebration: {
        variant: allDone ? "all" : "quest",
        message: allDone ? "All quests cleared!" : "Quest complete!",
        subMessage: questSubMessage(allDone, snap.streak),
      },
    };
  }

  return { baseline: nextBaseline, celebration: null };
}
