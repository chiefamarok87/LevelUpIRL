import { useCallback, useEffect, useRef, useState } from "react";
import RGL, { WidthProvider } from "react-grid-layout/legacy";
import "react-grid-layout/css/styles.css";
import { Settings2, Check, Pencil, Sparkles, Users } from "lucide-react";
import { Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useUserData } from "@/hooks/useUserData";
import { useHabits } from "@/hooks/useHabits";
import { useCompletions } from "@/hooks/useCompletions";
import { useRecentMoods, useMood } from "@/hooks/useMoods";
import { useRecentReflections, useReflection } from "@/hooks/useReflections";
import { apiRequest, queryClient } from "@/lib/queryClient";
import * as guestStorage from "@/lib/guestStorage";
import { usePlayerSpace } from "@/hooks/usePlayerSpace";
import Header from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import PlayerSpaceBackground from "@/components/playerspace/PlayerSpaceBackground";
import RoomDecorations from "@/components/playerspace/RoomDecorations";
import CustomizePanel from "@/components/playerspace/CustomizePanel";
import { WidgetShell, WidgetBody, AvatarHero, type WidgetCtx } from "@/components/playerspace/PlayerWidgets";
import CelebrationOverlay from "@/components/CelebrationOverlay";
import { THEMES_BY_ID, WIDGETS_BY_ID } from "@shared/playerSpaceCatalog";
import type { PlayerSpaceState } from "@/hooks/usePlayerSpace";
import type { WidgetLayoutItem, DecorationItem } from "@shared/schema";
import { resolveAppearance, type AvatarAppearance } from "@shared/avatarCatalog";

const Grid: any = WidthProvider(RGL as any);
type Layout = { i: string; x: number; y: number; w: number; h: number; minW?: number; minH?: number };

type QuestType = "daily" | "side" | "boss";
const XP_MULT: Record<QuestType, number> = { daily: 1, side: 1.2, boss: 1.5 };

const LEVEL_TITLES = [
  { min: 1, max: 2, title: "Beginner Grinder" },
  { min: 3, max: 5, title: "Rising Player" },
  { min: 6, max: 10, title: "Focused Player" },
  { min: 11, max: 20, title: "Disciplined Builder" },
  { min: 21, max: 30, title: "Veteran Achiever" },
  { min: 31, max: 50, title: "Elite Performer" },
  { min: 51, max: 999, title: "IRL Champion" },
];
const getLevelTitle = (lvl: number) => LEVEL_TITLES.find((t) => lvl >= t.min && lvl <= t.max)?.title || "IRL Champion";

function buildThemeVars(space: PlayerSpaceState): React.CSSProperties {
  const theme = THEMES_BY_ID[space.theme];
  const primary = space.primaryColor ?? theme?.primary ?? null;
  const accent = space.accentColor ?? theme?.accent ?? null;
  const glow = space.glowColor ?? theme?.glow ?? "265 85% 60%";
  const vars: Record<string, string> = { "--ps-glow": glow };
  if (primary) {
    vars["--primary"] = primary;
    vars["--ring"] = primary;
    vars["--sidebar-primary"] = primary;
  }
  if (accent) {
    vars["--chart-2"] = accent;
  }
  return vars as React.CSSProperties;
}

interface Celebration { id: number; x: number; y: number; text: string; }

export default function PlayerSpace() {
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const today = new Date().toISOString().split("T")[0];

  const { user, inRecoveryMode, checkStreak, refreshGuestUser, isLoaded } = useUserData();
  const { habits, createHabit } = useHabits();
  const { completions, completeHabit, isLoaded: completionsLoaded } = useCompletions(today, refreshGuestUser);
  const { moods: recentMoods, refresh: refreshRecentMoods } = useRecentMoods();
  const { mood: todayMood, saveMood } = useMood(today, refreshGuestUser, refreshRecentMoods);
  const { reflections: recentReflections, refresh: refreshRecentReflections } = useRecentReflections();
  const { reflection: todayReflection, saveReflection } = useReflection(today, refreshRecentReflections);

  const { space, save } = usePlayerSpace();
  const [editing, setEditing] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [celebrations, setCelebrations] = useState<Celebration[]>([]);
  const celebrationId = useRef(0);

  // Prominent quest-completion + level-up celebration (confetti + companion)
  const [bigCelebration, setBigCelebration] = useState<{
    id: number;
    variant: "quest" | "all" | "levelup";
    message: string;
    subMessage?: string;
    level?: number;
  } | null>(null);
  const prevCompletedRef = useRef(0);
  const bigCelebReady = useRef(false);
  const bigCelebId = useRef(0);
  const prevLevelRef = useRef<number>(user?.currentLevel || 1);
  const levelReady = useRef(false);

  const { data: authAvatar } = useQuery<any>({ queryKey: ["/api/avatar/config"], enabled: isAuthenticated });
  const guestAvatar = !isAuthenticated ? guestStorage.getGuestAvatarConfig() : null;
  const rawAvatar = isAuthenticated ? authAvatar : guestAvatar;
  const avatarAppearance: AvatarAppearance | null = rawAvatar ? resolveAppearance(rawAvatar) : null;

  const bonusXPMutation = useMutation({
    mutationFn: async (xp: number) => {
      if (isAuthenticated) {
        const res = await apiRequest("POST", "/api/xp/bonus", { xp });
        return res.json();
      }
      return guestStorage.awardGuestBonusXP(xp);
    },
    onSuccess: () => {
      if (isAuthenticated) queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      else refreshGuestUser();
    },
  });

  useEffect(() => { checkStreak(); }, []);

  // Quest-completion celebration. We wait for the real completions to load, then
  // the first loaded render only records the baseline (no celebration), so the
  // initial 0 → N jump on load never fires. Only genuine increases afterwards
  // celebrate — regardless of how long loading took.
  useEffect(() => {
    if (!completionsLoaded) return;
    const count = completions.length;
    const total = habits.length;
    if (!bigCelebReady.current) {
      prevCompletedRef.current = count;
      bigCelebReady.current = true;
      return;
    }
    if (count > prevCompletedRef.current) {
      const allDone = total > 0 && count >= total;
      const streakNow = user?.currentStreak || 0;
      bigCelebId.current += 1;
      setBigCelebration({
        id: bigCelebId.current,
        variant: allDone ? "all" : "quest",
        message: allDone ? "All quests cleared!" : "Quest complete!",
        subMessage: allDone
          ? "Legendary work today — you've earned your rest."
          : streakNow >= 3
            ? `${streakNow}-day streak burning bright. Keep going!`
            : "Nice momentum — keep it rolling.",
      });
    }
    prevCompletedRef.current = count;
  }, [completions.length, habits.length, user?.currentStreak, completionsLoaded]);

  // Celebrate crossing into a new level — the biggest milestone. This effect
  // is declared AFTER the quest effect so that when a completion triggers both
  // in the same render, the level-up celebration wins (the bigger reward). We
  // wait for the real user data to load, then the first loaded render only
  // records the baseline level (no celebration), so the default 1 → real-level
  // jump on load never fires a false celebration, no matter how long loading takes.
  useEffect(() => {
    if (!isLoaded) return;
    const lvl = user?.currentLevel || 1;
    if (!levelReady.current) {
      prevLevelRef.current = lvl;
      levelReady.current = true;
      return;
    }
    if (lvl > prevLevelRef.current) {
      bigCelebId.current += 1;
      setBigCelebration({
        id: bigCelebId.current,
        variant: "levelup",
        level: lvl,
        message: `Level ${lvl} reached!`,
        subMessage: `You're now a ${getLevelTitle(lvl)}.`,
      });
      prevLevelRef.current = lvl;
    }
  }, [user?.currentLevel, isLoaded]);

  const currentStreak = user?.currentStreak || 0;
  const currentLevel = user?.currentLevel || 1;
  const totalXP = user?.totalXP || 0;
  const currentLevelXP = totalXP % 1000;
  const completedToday = completions.length;
  const dailyXP = completions.reduce((s: number, c: any) => s + c.xpEarned, 0);
  const todayMoodValue = (todayMood as any)?.mood;

  const habitsWithCompletion = habits.map((h: any) => ({ ...h, completed: completions.some((c: any) => c.habitId === h.id) }));

  const popCelebration = (text: string) => {
    const id = celebrationId.current++;
    setCelebrations((prev) => [...prev, { id, x: 40 + Math.random() * 20, y: 30 + Math.random() * 15, text }]);
    setTimeout(() => setCelebrations((prev) => prev.filter((c) => c.id !== id)), 1600);
  };

  const handleCompleteHabit = (id: string) => {
    const habit = habits.find((h: any) => h.id === id);
    if (!habit) return;
    const isCompleted = completions.some((c: any) => c.habitId === id);
    const questType: QuestType = (habit.questType as QuestType) || "daily";
    const xpValue = Math.floor(habit.xpValue * XP_MULT[questType]);
    completeHabit({ habitId: id, xpValue, isCompleted });
    if (!isCompleted) popCelebration(`+${xpValue} XP`);
  };

  const handleCreateHabit = (data: any) => {
    createHabit(data);
    toast({ title: "Quest created!", description: "Start earning XP by completing it daily." });
  };

  const handleTimerComplete = (xp: number, category: string) => {
    bonusXPMutation.mutate(xp);
    popCelebration(`+${xp} XP`);
    toast({ title: `Time block complete! +${xp} XP`, description: `Great work on your ${category} session.` });
  };

  const handleAddDecoration = (type: string) => {
    const id = (globalThis.crypto?.randomUUID?.() ?? `d-${Date.now()}-${Math.random()}`);
    const next: DecorationItem[] = [...space.decorations, { id, type, x: 25 + Math.random() * 50, y: 25 + Math.random() * 50, scale: 1 }];
    save({ decorations: next });
  };

  const handleDecorationsChange = (decorations: DecorationItem[]) => save({ decorations });

  const handleLayoutChange = (layout: Layout[]) => {
    if (!editing) return;
    const cleaned: WidgetLayoutItem[] = layout.map((l) => ({
      i: l.i, x: l.x, y: l.y, w: l.w, h: l.h,
      minW: WIDGETS_BY_ID[l.i]?.defaultSize.minW,
      minH: WIDGETS_BY_ID[l.i]?.defaultSize.minH,
    }));
    save({ layouts: { ...space.layouts, [space.activeLayout]: cleaned } });
  };

  const ctx: WidgetCtx = {
    isAuthenticated, avatarAppearance, avatarName: rawAvatar?.avatarName, user,
    habits, habitsWithCompletion, completions,
    currentStreak, currentLevel, totalXP, currentLevelXP, dailyXP, completedToday,
    todayMood, todayMoodValue, recentMoods, todayReflection, recentReflections,
    inRecoveryMode, levelTitle: getLevelTitle(currentLevel),
    onCompleteHabit: handleCompleteHabit, onCreateHabit: handleCreateHabit,
    onSaveMood: saveMood, onSaveReflection: saveReflection, onTimerComplete: handleTimerComplete,
  };

  // Auto-size each widget box to its content so nothing scrolls inside it.
  // WidgetShell reports the natural pixel height of its content; we convert
  // that into grid row units (rowHeight 32 + vertical margin 12 = 44px/row).
  const ROW = 32;
  const MARGIN_Y = 12;
  const pxToUnits = (px: number) => Math.ceil((px + MARGIN_Y + 4) / (ROW + MARGIN_Y));
  const [widgetHeights, setWidgetHeights] = useState<Record<string, number>>({});
  const handleMeasure = useCallback((id: string, px: number) => {
    setWidgetHeights((prev) => (Math.abs((prev[id] ?? -1) - px) < 2 ? prev : { ...prev, [id]: px }));
  }, []);

  // Force every widget to be a full-width horizontal panel and stack them
  // vertically. This also migrates any legacy narrow (w<12) layout persisted in
  // localStorage / the DB — those would otherwise render as cramped columns.
  const rawLayout = (space.layouts[space.activeLayout] || []).filter((w) => w.i !== "avatar");
  const layout = [...rawLayout]
    .sort((a, b) => (a.y - b.y) || (a.x - b.x))
    .reduce<WidgetLayoutItem[]>((acc, item) => {
      const def = WIDGETS_BY_ID[item.i]?.defaultSize;
      const measured = widgetHeights[item.i];
      // Prefer the measured content height; fall back to the catalog default
      // until the first measurement arrives.
      const h = measured
        ? Math.max(def?.minH ?? 2, pxToUnits(measured))
        : (item.w === 12 ? item.h : (def?.h ?? item.h));
      const y = acc.reduce((sum, p) => sum + p.h, 0);
      acc.push({ ...item, x: 0, w: 12, y, h, minW: def?.minW, minH: def?.minH });
      return acc;
    }, []);

  return (
    <div className="min-h-screen bg-background" style={buildThemeVars(space)}>
      <Header />

      {bigCelebration && (
        <CelebrationOverlay
          key={bigCelebration.id}
          variant={bigCelebration.variant}
          message={bigCelebration.message}
          subMessage={bigCelebration.subMessage}
          level={bigCelebration.level}
          avatarAppearance={avatarAppearance}
          onDone={() => setBigCelebration(null)}
        />
      )}

      <div className="relative min-h-[calc(100vh-4rem)] overflow-hidden">
        <PlayerSpaceBackground backgroundId={space.background} />
        <RoomDecorations decorations={space.decorations} editing={editing} onChange={handleDecorationsChange} />

        {/* Celebration juice */}
        {celebrations.map((c) => (
          <span key={c.id} className="ps-celebrate-token text-chart-4" style={{ left: `${c.x}%`, top: `${c.y}%`, textShadow: "0 0 12px hsl(var(--ps-glow))" }}>
            {c.text}
          </span>
        ))}

        {/* Space toolbar */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-4 py-3 md:px-6">
          <h1 className="text-lg font-bold font-display text-white drop-shadow" data-testid="text-space-title">
            {ctx.avatarName || user?.firstName || "Hero"}'s Space{!isAuthenticated && " · Guest"}
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            {isAuthenticated && user?.id && (
              <Link href={`/space/${user.id}`}>
                <Button size="sm" variant="outline" className="gap-2 border-white/30 bg-background/30 text-white backdrop-blur-sm" data-testid="button-view-public">
                  <Users className="h-3.5 w-3.5" /> Public View
                </Button>
              </Link>
            )}
            <Button
              size="sm"
              variant={editing ? "default" : "outline"}
              className={editing ? "gap-2" : "gap-2 border-white/30 bg-background/30 text-white backdrop-blur-sm"}
              onClick={() => setEditing((e) => !e)}
              data-testid="button-toggle-edit"
            >
              {editing ? <><Check className="h-3.5 w-3.5" /> Done</> : <><Pencil className="h-3.5 w-3.5" /> Edit Room</>}
            </Button>
            <Button size="sm" className="gap-2" onClick={() => setPanelOpen(true)} data-testid="button-open-customize">
              <Settings2 className="h-3.5 w-3.5" /> Customize
            </Button>
          </div>
        </div>

        {/* Avatar hero banner */}
        <div className="relative z-10 px-2 pb-2 md:px-4">
          <AvatarHero ctx={ctx} />
        </div>

        {/* Widget HUD */}
        <div className="relative z-10 px-2 pb-24 md:px-4">
          {layout.length === 0 ? (
            <div className="mx-auto mt-16 max-w-md text-center">
              <Card className="bg-card/90 p-8 backdrop-blur-sm">
                <Sparkles className="mx-auto mb-3 h-8 w-8 text-primary" />
                <p className="mb-1 font-semibold">Your room is empty</p>
                <p className="mb-4 text-sm text-muted-foreground">Add widgets to build your headquarters.</p>
                <Button onClick={() => setPanelOpen(true)} data-testid="button-add-first-widget">Add Widgets</Button>
              </Card>
            </div>
          ) : (
            <Grid
              className={`player-grid ${editing ? "" : "is-static"}`}
              layout={layout as Layout[]}
              cols={12}
              rowHeight={32}
              margin={[12, 12]}
              isDraggable={editing}
              isResizable={false}
              draggableHandle=".widget-drag-handle"
              onLayoutChange={handleLayoutChange}
              compactType="vertical"
            >
              {layout.map((item) => (
                <div key={item.i} data-testid={`widget-${item.i}`}>
                  <WidgetShell
                    widgetId={item.i}
                    editing={editing}
                    onMeasure={handleMeasure}
                    onRemove={() => save({ layouts: { ...space.layouts, [space.activeLayout]: layout.filter((w) => w.i !== item.i) } })}
                  >
                    <WidgetBody id={item.i} ctx={ctx} />
                  </WidgetShell>
                </div>
              ))}
            </Grid>
          )}
        </div>

        {/* AI Companion — clean placeholder (owned by companion/presence system) */}
        <div className="pointer-events-none absolute bottom-4 left-4 z-10 hidden sm:block">
          <Card className="pointer-events-auto flex items-center gap-3 bg-card/80 px-3 py-2 backdrop-blur-sm ps-glow-ring">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/15">
              <Sparkles className="h-4 w-4 text-primary" />
            </div>
            <div>
              <p className="text-xs font-semibold leading-tight">AI Companion</p>
              <p className="text-[10px] text-muted-foreground leading-tight">Coming soon</p>
            </div>
          </Card>
        </div>
      </div>

      <CustomizePanel
        open={panelOpen}
        onOpenChange={setPanelOpen}
        space={space}
        userLevel={currentLevel}
        save={save}
        onAddDecoration={handleAddDecoration}
      />
    </div>
  );
}
