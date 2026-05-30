import { useCallback, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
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

// apiRequest throws `Error("<status>: <body>")` where the body is the JSON the
// route returned, e.g. `{"message":"Pet House is locked"}`. Pull out the
// human-readable message so the toast shows "Pet House is locked", not raw JSON.
function extractErrorMessage(err: Error): string {
  const raw = err?.message ?? "";
  const body = raw.replace(/^\d+:\s*/, "");
  try {
    const parsed = JSON.parse(body);
    if (parsed && typeof parsed.message === "string") return parsed.message;
  } catch {
    /* not JSON — fall through */
  }
  return body || "Something went wrong. Please try again.";
}

export function usePlayerSpace() {
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();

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
    onError: (err: Error) => {
      // Refetch the canonical server state so the UI doesn't show a change the
      // server rejected (e.g. a locked decoration), then tell the player why.
      if (isAuthenticated) {
        queryClient.invalidateQueries({ queryKey: ["/api/player-space"] });
      }
      toast({
        title: "Couldn't save changes",
        description: extractErrorMessage(err),
        variant: "destructive",
      });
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
