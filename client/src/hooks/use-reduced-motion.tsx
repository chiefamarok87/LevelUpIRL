import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

const REDUCE_MOTION_KEY = "level-up-irl-reduce-motion";

interface ReducedMotionContextValue {
  /** True when motion should be calmed (either the OS preference or the in-app toggle). */
  reducedMotion: boolean;
  /** The OS-level `prefers-reduced-motion: reduce` preference. */
  osReduceMotion: boolean;
  /** The in-app toggle the player controls directly. */
  appReduceMotion: boolean;
  setAppReduceMotion: (value: boolean) => void;
}

const ReducedMotionContext = createContext<ReducedMotionContextValue | null>(null);

function readStoredPreference(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(REDUCE_MOTION_KEY) === "true";
  } catch {
    return false;
  }
}

function readOsPreference(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function ReducedMotionProvider({ children }: { children: ReactNode }) {
  const [osReduceMotion, setOsReduceMotion] = useState<boolean>(readOsPreference);
  const [appReduceMotion, setAppReduceMotionState] = useState<boolean>(readStoredPreference);

  // Track the OS preference and react to live changes.
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handler = (e: MediaQueryListEvent) => setOsReduceMotion(e.matches);
    setOsReduceMotion(mq.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const reducedMotion = osReduceMotion || appReduceMotion;

  // Mirror the combined state onto <html> so CSS animations can be calmed too.
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.classList.toggle("reduce-motion", reducedMotion);
  }, [reducedMotion]);

  const setAppReduceMotion = useCallback((value: boolean) => {
    setAppReduceMotionState(value);
    try {
      window.localStorage.setItem(REDUCE_MOTION_KEY, String(value));
    } catch {
      // Ignore storage failures (private mode, etc.); the in-memory state still applies.
    }
  }, []);

  return (
    <ReducedMotionContext.Provider
      value={{ reducedMotion, osReduceMotion, appReduceMotion, setAppReduceMotion }}
    >
      {children}
    </ReducedMotionContext.Provider>
  );
}

export function useReducedMotion(): ReducedMotionContextValue {
  const ctx = useContext(ReducedMotionContext);
  if (!ctx) {
    throw new Error("useReducedMotion must be used within a ReducedMotionProvider");
  }
  return ctx;
}
