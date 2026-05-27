import { useState, useEffect, useCallback } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "./useAuth";
import * as guestStorage from "@/lib/guestStorage";

export function useUserData() {
  const { isAuthenticated, user: backendUser } = useAuth();
  const [guestUser, setGuestUser] = useState<any>(null);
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

  return {
    user: user || { totalXP: 0, currentLevel: 1, currentStreak: 0, firstName: 'Guest', inRecoveryMode: false },
    inRecoveryMode: isAuthenticated ? (backendUser as any)?.inRecoveryMode ?? inRecoveryMode : inRecoveryMode,
    checkStreak: checkStreakMutation.mutate,
    refreshGuestUser,
  };
}
