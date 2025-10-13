import { useState, useEffect, useCallback } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "./useAuth";
import * as guestStorage from "@/lib/guestStorage";

export function useUserData() {
  const { isAuthenticated, user: backendUser } = useAuth();
  const [guestUser, setGuestUser] = useState<any>(null);

  const refreshGuestUser = useCallback(() => {
    if (!isAuthenticated) {
      setGuestUser(guestStorage.getGuestUser());
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) {
      setGuestUser(guestStorage.getGuestUser());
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
        return updated;
      }
    },
    onSuccess: () => {
      if (isAuthenticated) {
        queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      }
    },
  });

  const user = isAuthenticated ? backendUser : guestUser;

  return {
    user: user || {
      totalXP: 0,
      currentLevel: 1,
      currentStreak: 0,
      firstName: 'Guest',
    },
    checkStreak: checkStreakMutation.mutate,
    refreshGuestUser,
  };
}
