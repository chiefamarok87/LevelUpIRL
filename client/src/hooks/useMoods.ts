import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "./useAuth";
import * as guestStorage from "@/lib/guestStorage";

export function useMood(date: string, refreshGuestUser?: () => void, refreshRecentMoods?: () => void) {
  const { isAuthenticated } = useAuth();
  const [guestMood, setGuestMood] = useState<any>(null);

  const backendQuery = useQuery<any>({
    queryKey: ['/api/moods', date],
    enabled: isAuthenticated,
  });

  useEffect(() => {
    if (!isAuthenticated) {
      setGuestMood(guestStorage.getGuestMood(date));
    }
  }, [isAuthenticated, date]);

  const saveMutation = useMutation({
    mutationFn: async (moodData: { mood: string; emotionalXP: number; moodDate: string }) => {
      if (isAuthenticated) {
        const res = await apiRequest('POST', '/api/moods', moodData);
        return res.json();
      } else {
        const saved = guestStorage.saveGuestMood(moodData);
        setGuestMood(saved);
        if (refreshGuestUser) {
          refreshGuestUser();
        }
        if (refreshRecentMoods) {
          refreshRecentMoods();
        }
        return saved;
      }
    },
    onSuccess: () => {
      if (isAuthenticated) {
        queryClient.invalidateQueries({ queryKey: ['/api/moods', date] });
        queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      }
    },
  });

  return {
    mood: isAuthenticated ? backendQuery.data : guestMood,
    isLoading: isAuthenticated ? backendQuery.isLoading : false,
    saveMood: saveMutation.mutate,
  };
}

export function useRecentMoods(days: number = 7) {
  const { isAuthenticated } = useAuth();
  const [guestMoods, setGuestMoods] = useState<any[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);

  const backendQuery = useQuery<any[]>({
    queryKey: ['/api/moods/recent/7'],
    enabled: isAuthenticated,
  });

  useEffect(() => {
    if (!isAuthenticated) {
      setGuestMoods(guestStorage.getRecentGuestMoods(days));
    }
  }, [isAuthenticated, days, refreshKey]);

  const refresh = () => {
    if (!isAuthenticated) {
      setRefreshKey(prev => prev + 1);
    }
  };

  return {
    moods: isAuthenticated ? (backendQuery.data || []) : guestMoods,
    isLoading: isAuthenticated ? backendQuery.isLoading : false,
    refresh,
  };
}
