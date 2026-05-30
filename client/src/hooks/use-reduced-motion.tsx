import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";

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

function cacheStoredPreference(value: boolean) {
  try {
    window.localStorage.setItem(REDUCE_MOTION_KEY, String(value));
  } catch {
    // Ignore storage failures (private mode, etc.); the in-memory state still applies.
  }
}

export function ReducedMotionProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated } = useAuth();
  const [osReduceMotion, setOsReduceMotion] = useState<boolean>(readOsPreference);
  // Seed from localStorage so returning devices apply the preference instantly
  // (no flicker) before the account value has a chance to load.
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

  // For signed-in players the account value is the source of truth. Once it
  // loads, apply it and cache it locally so the preference follows them across
  // devices (and so future loads on this device stay flicker-free).
  const accountReduceMotion = isAuthenticated ? user?.reduceMotion : undefined;
  useEffect(() => {
    if (typeof accountReduceMotion !== "boolean") return;
    setAppReduceMotionState(accountReduceMotion);
    cacheStoredPreference(accountReduceMotion);
  }, [accountReduceMotion]);

  const reducedMotion = osReduceMotion || appReduceMotion;

  // Mirror the combined state onto <html> so CSS animations can be calmed too.
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.classList.toggle("reduce-motion", reducedMotion);
  }, [reducedMotion]);

  const setAppReduceMotion = useCallback((value: boolean) => {
    setAppReduceMotionState(value);
    cacheStoredPreference(value);
    // Persist to the account when signed in so the preference syncs everywhere.
    // localStorage remains the fallback for guests / signed-out players.
    if (isAuthenticated) {
      apiRequest("PATCH", "/api/auth/user/preferences", { reduceMotion: value })
        .then(() => queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] }))
        .catch(() => {
          // Network/save failure: the local value still applies; it'll re-sync
          // on the next successful toggle or page load.
        });
    }
  }, [isAuthenticated]);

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
