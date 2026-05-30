import { useCallback, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import * as guestStorage from "@/lib/guestStorage";
import { defaultPlayerSpace } from "@shared/playerSpaceCatalog";
import type { PlayerSpace, WidgetLayoutItem, DecorationItem } from "@shared/schema";

export interface PlayerSpaceState {
  background: string;
  theme: string;
  primaryColor: string | null;
  accentColor: string | null;
  glowColor: string | null;
  activeLayout: string;
  layouts: Record<string, WidgetLayoutItem[]>;
  decorations: DecorationItem[];
  likes: number;
}

export type PlayerSpacePatch = Partial<PlayerSpaceState>;

export function usePlayerSpace() {
  const { isAuthenticated } = useAuth();

  const { data: authSpace, isLoading } = useQuery<PlayerSpace>({
    queryKey: ["/api/player-space"],
    enabled: isAuthenticated,
  });

  const [guestSpace, setGuestSpace] = useState<PlayerSpaceState>(
    () => guestStorage.getGuestPlayerSpace() as PlayerSpaceState,
  );

  const base = defaultPlayerSpace();
  const space: PlayerSpaceState = {
    ...base,
    ...(isAuthenticated ? (authSpace as Partial<PlayerSpaceState>) : guestSpace),
  } as PlayerSpaceState;

  const saveMutation = useMutation({
    mutationFn: async (patch: PlayerSpacePatch) => {
      if (isAuthenticated) {
        const res = await apiRequest("PUT", "/api/player-space", patch);
        return res.json();
      }
      return guestStorage.saveGuestPlayerSpace(patch as Record<string, unknown>);
    },
    onSuccess: (data) => {
      if (isAuthenticated) {
        queryClient.setQueryData(["/api/player-space"], data);
      } else {
        setGuestSpace(guestStorage.getGuestPlayerSpace() as PlayerSpaceState);
      }
    },
  });

  const save = useCallback(
    (patch: PlayerSpacePatch) => saveMutation.mutate(patch),
    [saveMutation],
  );

  return {
    space,
    isLoading: isAuthenticated && isLoading,
    save,
    isSaving: saveMutation.isPending,
  };
}
