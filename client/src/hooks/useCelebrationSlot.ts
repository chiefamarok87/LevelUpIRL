import { useEffect, useRef, useState } from "react";
import {
  evaluateMilestone,
  initialBaseline,
  celebrationPriority,
  type MilestoneBaseline,
  type CelebrationEvent,
} from "@/lib/celebrationLogic";

// Inputs the celebration slot evaluates each render. `loaded` is the combined
// "user data AND today's completions have loaded" flag; `identity` is the signed
// -in identity (`auth:<id>` or `guest`) so a guest↔account swap re-syncs silently.
export interface CelebrationSlotInput {
  loaded: boolean;
  identity?: string;
  level: number;
  completedCount: number;
  totalHabits: number;
  streak: number;
  levelTitle: string;
}

export interface ActiveCelebration extends CelebrationEvent {
  id: number;
}

// Shared celebration "slot" used by Home and PlayerSpace. It owns the milestone
// baseline (held across renders), runs the pure evaluator, and shows at most one
// celebration at a time.
//
// Why the priority guard: a completion is reported by two independent queries
// (today's completions and the user/level), which can settle in SEPARATE
// renders. The evaluator advances its baseline each render, so when the level
// query lands first a "levelup" is emitted, then the trailing completion-count
// bump would emit a lower "all"/"quest" and clobber the level-up. We therefore
// only ever UPGRADE the celebration on screen, never downgrade it, until it is
// dismissed.
export function useCelebrationSlot(input: CelebrationSlotInput) {
  const [celebration, setCelebration] = useState<ActiveCelebration | null>(null);
  const milestoneRef = useRef<MilestoneBaseline>(
    initialBaseline(input.level, input.completedCount, input.identity),
  );
  const celebId = useRef(0);
  const activePriorityRef = useRef(0);

  useEffect(() => {
    const { baseline, celebration: next } = evaluateMilestone(milestoneRef.current, {
      loaded: input.loaded,
      identity: input.identity,
      level: input.level,
      completedCount: input.completedCount,
      totalHabits: input.totalHabits,
      streak: input.streak,
      levelTitle: input.levelTitle,
    });
    milestoneRef.current = baseline;
    if (next) {
      const nextPriority = celebrationPriority(next.variant);
      if (activePriorityRef.current === 0 || nextPriority >= activePriorityRef.current) {
        activePriorityRef.current = nextPriority;
        celebId.current += 1;
        setCelebration({ id: celebId.current, ...next });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    input.level,
    input.completedCount,
    input.totalHabits,
    input.streak,
    input.loaded,
    input.identity,
  ]);

  const dismiss = () => {
    setCelebration(null);
    activePriorityRef.current = 0;
  };

  // The level before the most recent committed change — read at render time
  // (e.g. by the daily recap) to show the level the user climbed from.
  return { celebration, dismiss, prevLevel: milestoneRef.current.prevLevel };
}
