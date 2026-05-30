import { useState } from "react";
import { useRoute, Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Heart, ArrowLeft, Flame, Trophy, Target, Coins } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import Header from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import PlayerSpaceBackground from "@/components/playerspace/PlayerSpaceBackground";
import RoomDecorations from "@/components/playerspace/RoomDecorations";
import AvatarDisplay from "@/components/AvatarDisplay";
import StatsCard from "@/components/StatsCard";
import { WidgetShell, AchievementGrid, deriveAchievements } from "@/components/playerspace/PlayerWidgets";
import { THEMES_BY_ID } from "@shared/playerSpaceCatalog";
import type { PlayerSpaceState } from "@/hooks/usePlayerSpace";
import { resolveAppearance, type AvatarAppearance } from "@shared/avatarCatalog";

interface SpaceViewData {
  owner: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    currentLevel: number;
    currentStreak: number;
    totalXP: number;
  };
  space: PlayerSpaceState;
  avatar: any | null;
}

function buildThemeVars(space?: PlayerSpaceState): React.CSSProperties {
  if (!space) return {};
  const theme = THEMES_BY_ID[space.theme];
  const primary = space.primaryColor ?? theme?.primary ?? null;
  const accent = space.accentColor ?? theme?.accent ?? null;
  const glow = space.glowColor ?? theme?.glow ?? "265 85% 60%";
  const vars: Record<string, string> = { "--ps-glow": glow };
  if (primary) { vars["--primary"] = primary; vars["--ring"] = primary; }
  if (accent) { vars["--chart-2"] = accent; }
  return vars as React.CSSProperties;
}

export default function SpaceView() {
  const [, params] = useRoute("/space/:userId");
  const userId = params?.userId;
  const [liked, setLiked] = useState(false);

  const { data, isLoading, error } = useQuery<SpaceViewData>({
    queryKey: ["/api/player-space", userId],
    enabled: !!userId,
  });

  const [likes, setLikes] = useState<number | null>(null);
  const likeMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/player-space/${userId}/like`, {});
      return res.json() as Promise<{ likes: number }>;
    },
    onSuccess: (d) => { setLikes(d.likes); setLiked(true); },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto p-6"><Skeleton className="h-96 w-full" /></div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto p-12 text-center">
          <p className="mb-4 text-muted-foreground">This player's space could not be found.</p>
          <Link href="/social"><Button variant="outline" className="gap-2"><ArrowLeft className="h-4 w-4" /> Back to Community</Button></Link>
        </div>
      </div>
    );
  }

  const { owner, space, avatar } = data;
  const appearance: AvatarAppearance | null = avatar ? resolveAppearance(avatar) : null;
  const displayName = avatar?.avatarName || owner.firstName || "Player";
  const likeCount = likes ?? space.likes ?? 0;

  const achievements = deriveAchievements({
    currentLevel: owner.currentLevel,
    currentStreak: owner.currentStreak,
    totalXP: owner.totalXP,
    completedToday: owner.totalXP > 0 ? 1 : 0,
    moodLogged: false,
  });

  return (
    <div className="min-h-screen bg-background" style={buildThemeVars(space)}>
      <Header />
      <div className="relative min-h-[calc(100vh-4rem)] overflow-hidden">
        <PlayerSpaceBackground backgroundId={space.background} />
        <RoomDecorations decorations={space.decorations || []} />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-4 py-3 md:px-6">
          <Link href="/social">
            <Button size="sm" variant="outline" className="gap-2 border-white/30 bg-background/30 text-white backdrop-blur-sm" data-testid="button-back-community">
              <ArrowLeft className="h-3.5 w-3.5" /> Community
            </Button>
          </Link>
          <Button
            size="sm"
            className="gap-2"
            disabled={liked || likeMutation.isPending}
            onClick={() => likeMutation.mutate()}
            data-testid="button-like-space"
          >
            <Heart className={`h-3.5 w-3.5 ${liked ? "fill-current" : ""}`} />
            {likeCount} {likeCount === 1 ? "Like" : "Likes"}
          </Button>
        </div>

        <div className="relative z-10 mx-auto max-w-4xl px-3 pb-2 md:px-4">
          <Card className="flex flex-wrap items-center gap-4 ps-glow-ring bg-card/85 p-4 backdrop-blur-sm sm:gap-6 sm:p-5">
            <div className="shrink-0">
              <AvatarDisplay appearance={appearance || undefined} size="md" />
            </div>
            <div className="min-w-[200px] flex-1 space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">Level {owner.currentLevel}</p>
              <h2 className="text-2xl font-bold font-display leading-tight" data-testid="text-owner-name">{displayName}</h2>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-1">
                <span className="flex items-center gap-1.5 text-sm">
                  <Flame className="h-4 w-4 text-chart-1" />
                  <span className="font-mono font-bold">{owner.currentStreak}</span>
                  <span className="text-xs text-muted-foreground">Day Streak</span>
                </span>
                <span className="flex items-center gap-1.5 text-sm">
                  <Trophy className="h-4 w-4 text-primary" />
                  <span className="font-mono font-bold">{owner.totalXP.toLocaleString()}</span>
                  <span className="text-xs text-muted-foreground">Total XP</span>
                </span>
              </div>
            </div>
          </Card>
        </div>

        <div className="relative z-10 mx-auto grid max-w-4xl gap-4 px-3 pb-24 sm:grid-cols-2 md:px-4">
          <WidgetShell widgetId="stats">
            <div className="space-y-3">
              <StatsCard title="Current Streak" value={`${owner.currentStreak} days`} icon={Flame} iconColor="text-chart-1" />
              <StatsCard title="Total XP" value={owner.totalXP.toLocaleString()} icon={Trophy} iconColor="text-primary" />
              <StatsCard title="Level" value={`${owner.currentLevel}`} icon={Target} iconColor="text-chart-3" />
              <StatsCard title="Space Likes" value={`${likeCount}`} icon={Coins} iconColor="text-chart-4" />
            </div>
          </WidgetShell>

          <div className="sm:col-span-2">
            <WidgetShell widgetId="achievements">
              <AchievementGrid achievements={achievements} />
            </WidgetShell>
          </div>
        </div>
      </div>
    </div>
  );
}
