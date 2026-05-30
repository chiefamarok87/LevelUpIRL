import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "./useAuth";
import * as guestStorage from "@/lib/guestStorage";

export function useCompletions(date: string, refreshGuestUser?: () => void) {
  const { isAuthenticated } = useAuth();
  const [guestCompletions, setGuestCompletions] = useState<any[]>([]);
  const [guestLoaded, setGuestLoaded] = useState(false);

  // Backend query (only when authenticated)
  const backendQuery = useQuery<any[]>({
    queryKey: ['/api/completions', date],
    enabled: isAuthenticated,
  });

  // Guest mode
  useEffect(() => {
    if (!isAuthenticated) {
      setGuestCompletions(guestStorage.getGuestCompletions(date));
      setGuestLoaded(true);
    }
  }, [isAuthenticated, date]);

  const completeMutation = useMutation({
    mutationFn: async ({ habitId, xpValue, isCompleted }: { habitId: string; xpValue: number; isCompleted: boolean }) => {
      if (isAuthenticated) {
        if (isCompleted) {
          await apiRequest('DELETE', `/api/completions/${habitId}/${date}`);
        } else {
          const res = await apiRequest('POST', '/api/completions', {
            habitId,
            completedDate: date,
            xpEarned: xpValue,
          });
          return res.json();
        }
      } else {
        if (isCompleted) {
          guestStorage.deleteGuestCompletion(habitId, date);
        } else {
          guestStorage.createGuestCompletion({
            habitId,
            completedDate: date,
            xpEarned: xpValue,
          });
        }
        setGuestCompletions(guestStorage.getGuestCompletions(date));
        if (refreshGuestUser) {
          refreshGuestUser();
        }
      }
    },
    onSuccess: () => {
      if (isAuthenticated) {
        queryClient.invalidateQueries({ queryKey: ['/api/completions', date] });
        queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      }
    },
  });

  return {
    completions: isAuthenticated ? (backendQuery.data || []) : guestCompletions,
    isLoading: isAuthenticated ? backendQuery.isLoading : false,
    // True once the real completions have loaded (backend query settled, or guest
    // data read from storage). Used to set celebration baselines without a timer.
    isLoaded: isAuthenticated ? !backendQuery.isLoading : guestLoaded,
    completeHabit: completeMutation.mutate,
  };
}
