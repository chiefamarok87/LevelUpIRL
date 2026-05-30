import { useState, useEffect, useCallback } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "./useAuth";
import * as guestStorage from "@/lib/guestStorage";

export function useUserData() {
  const { isAuthenticated, user: backendUser, isLoading: authLoading } = useAuth();
  const [guestUser, setGuestUser] = useState<any>(null);
  const [guestLoaded, setGuestLoaded] = useState(false);
  const [inRecoveryMode, setInRecoveryMode] = useState(false);

  const refreshGuestUser = useCallback(() => {
    if (!isAuthenticated) {
      const u = guestStorage.getGuestUser();
      setGuestUser(u);
      setInRecoveryMode(u.inRecoveryMode || false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) {
      const u = guestStorage.getGuestUser();
      setGuestUser(u);
      setInRecoveryMode(u.inRecoveryMode || false);
      setGuestLoaded(true);
    }
  }, [isAuthenticated]);

  const checkStreakMutation = useMutation({
    mutationFn: async () => {
      if (isAuthenticated) {
        const res = await apiRequest('POST', '/api/streak/check');
        return res.json();
      } else {
        const updated = guestStorage.checkGuestStreak();
        setGuestUser(updated);
        setInRecoveryMode(updated.inRecoveryMode || false);
        return updated;
      }
    },
    onSuccess: (data: any) => {
      if (data?.inRecoveryMode !== undefined) {
        setInRecoveryMode(data.inRecoveryMode);
      }
      if (isAuthenticated) {
        queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      }
    },
  });

  const user = isAuthenticated ? backendUser : guestUser;

  // Whether the *real* user data has finished loading. This is keyed off actual
  // load state (auth query settled, or guest data read from storage) rather than
  // a fixed timer, so celebration baselines stay correct even on slow networks.
  const isLoaded = authLoading ? false : isAuthenticated ? !!backendUser : guestLoaded;

  // Stable key for the *currently active* identity. Flips when a guest logs in
  // or an authenticated user logs out to guest, even without a page reload. The
  // celebration logic uses this to re-sync its baseline silently on a swap
  // instead of mistaking the new identity's progress for a fresh milestone.
  const identityKey = isAuthenticated
    ? `auth:${(backendUser as any)?.id ?? ''}`
    : 'guest';

  return {
    user: user || { totalXP: 0, currentLevel: 1, currentStreak: 0, firstName: 'Guest', inRecoveryMode: false },
    inRecoveryMode: isAuthenticated ? (backendUser as any)?.inRecoveryMode ?? inRecoveryMode : inRecoveryMode,
    isLoaded,
    identityKey,
    checkStreak: checkStreakMutation.mutate,
    refreshGuestUser,
  };
}
