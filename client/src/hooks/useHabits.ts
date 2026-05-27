import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "./useAuth";
import * as guestStorage from "@/lib/guestStorage";

type QuestType = "daily" | "side" | "boss";

export function useHabits() {
  const { isAuthenticated } = useAuth();
  const [guestHabits, setGuestHabits] = useState<any[]>([]);

  const backendQuery = useQuery<any[]>({
    queryKey: ['/api/habits'],
    enabled: isAuthenticated,
  });

  useEffect(() => {
    if (!isAuthenticated) {
      setGuestHabits(guestStorage.getGuestHabits());
    }
  }, [isAuthenticated]);

  const createMutation = useMutation({
    mutationFn: async (habitData: { title: string; xpValue: number; icon: string; questType?: QuestType }) => {
      if (isAuthenticated) {
        const res = await apiRequest('POST', '/api/habits', habitData);
        return res.json();
      } else {
        const newHabit = guestStorage.createGuestHabit({
          ...habitData,
          questType: habitData.questType || 'daily',
        });
        setGuestHabits(guestStorage.getGuestHabits());
        return newHabit;
      }
    },
    onSuccess: () => {
      if (isAuthenticated) {
        queryClient.invalidateQueries({ queryKey: ['/api/habits'] });
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      if (isAuthenticated) {
        await apiRequest('DELETE', `/api/habits/${id}`);
      } else {
        guestStorage.deleteGuestHabit(id);
        setGuestHabits(guestStorage.getGuestHabits());
      }
    },
    onSuccess: () => {
      if (isAuthenticated) {
        queryClient.invalidateQueries({ queryKey: ['/api/habits'] });
      }
    },
  });

  return {
    habits: isAuthenticated ? (backendQuery.data || []) : guestHabits,
    isLoading: isAuthenticated ? backendQuery.isLoading : false,
    createHabit: createMutation.mutate,
    deleteHabit: deleteMutation.mutate,
  };
}
