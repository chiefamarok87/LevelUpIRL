import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "./useAuth";
import * as guestStorage from "@/lib/guestStorage";

export function useReflection(date: string, refreshRecentReflections?: () => void) {
  const { isAuthenticated } = useAuth();
  const [guestReflection, setGuestReflection] = useState<any>(null);

  const backendQuery = useQuery<any>({
    queryKey: ['/api/reflections', date],
    enabled: isAuthenticated,
  });

  useEffect(() => {
    if (!isAuthenticated) {
      setGuestReflection(guestStorage.getGuestReflection(date));
    }
  }, [isAuthenticated, date]);

  const saveMutation = useMutation({
    mutationFn: async (reflectionData: { content: string; reflectionDate: string }) => {
      if (isAuthenticated) {
        const res = await apiRequest('POST', '/api/reflections', reflectionData);
        return res.json();
      } else {
        const saved = guestStorage.saveGuestReflection(reflectionData);
        setGuestReflection(saved);
        if (refreshRecentReflections) {
          refreshRecentReflections();
        }
        return saved;
      }
    },
    onSuccess: () => {
      if (isAuthenticated) {
        queryClient.invalidateQueries({ queryKey: ['/api/reflections', date] });
        queryClient.invalidateQueries({ queryKey: ['/api/reflections/recent/7'] });
      }
    },
  });

  return {
    reflection: isAuthenticated ? backendQuery.data : guestReflection,
    isLoading: isAuthenticated ? backendQuery.isLoading : false,
    saveReflection: saveMutation.mutate,
  };
}

export function useRecentReflections(days: number = 7) {
  const { isAuthenticated } = useAuth();
  const [guestReflections, setGuestReflections] = useState<any[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);

  const backendQuery = useQuery<any[]>({
    queryKey: ['/api/reflections/recent/7'],
    enabled: isAuthenticated,
  });

  useEffect(() => {
    if (!isAuthenticated) {
      setGuestReflections(guestStorage.getRecentGuestReflections(days));
    }
  }, [isAuthenticated, days, refreshKey]);

  const refresh = () => {
    if (!isAuthenticated) {
      setRefreshKey(prev => prev + 1);
    }
  };

  return {
    reflections: isAuthenticated ? (backendQuery.data || []) : guestReflections,
    isLoading: isAuthenticated ? backendQuery.isLoading : false,
    refresh,
  };
}
