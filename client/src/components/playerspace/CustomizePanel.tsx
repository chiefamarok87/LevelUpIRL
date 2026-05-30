import { useState } from "react";
import { Lock, Plus, Trash2, Check } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  BACKGROUNDS, THEMES, DECORATIONS, WIDGETS, RARITY_META,
  isUnlocked, BACKGROUNDS_BY_ID, THEMES_BY_ID,
} from "@shared/playerSpaceCatalog";
import type { DecorationItem, WidgetLayoutItem } from "@shared/schema";
import type { PlayerSpaceState, PlayerSpacePatch } from "@/hooks/usePlayerSpace";

function RarityBadge({ rarity }: { rarity: keyof typeof RARITY_META }) {
  const meta = RARITY_META[rarity];
  return (
    <Badge variant="outline" className="text-[10px]" style={{ borderColor: `hsl(${meta.color} / .6)`, color: `hsl(${meta.color})` }}>
      {meta.label}
    </Badge>
  );
}

function LockTag({ level }: { level: number }) {
  return (
    <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
      <Lock className="h-3 w-3" /> Lvl {level}
    </span>
  );
}

interface CustomizePanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  space: PlayerSpaceState;
  userLevel: number;
  save: (patch: PlayerSpacePatch) => void;
  onAddDecoration: (type: string) => void;
}

export default function CustomizePanel({
  open, onOpenChange, space, userLevel, save, onAddDecoration,
}: CustomizePanelProps) {
  const [newLayoutName, setNewLayoutName] = useState("");
  const layoutNames = Object.keys(space.layouts || {});

  const toggleWidget = (widgetId: string) => {
    const current = space.layouts[space.activeLayout] || [];
    const exists = current.some((w) => w.i === widgetId);
    let next: WidgetLayoutItem[];
    if (exists) {
      next = current.filter((w) => w.i !== widgetId);
    } else {
      const def = WIDGETS.find((w) => w.id === widgetId)!;
      const maxY = current.reduce((m, w) => Math.max(m, w.y + w.h), 0);
      next = [...current, { i: widgetId, x: 0, y: maxY, ...def.defaultSize }];
    }
    save({ layouts: { ...space.layouts, [space.activeLayout]: next } });
  };

  const addLayout = () => {
    const name = newLayoutName.trim().slice(0, 40);
    if (!name || space.layouts[name]) return;
    save({
      layouts: { ...space.layouts, [name]: space.layouts[space.activeLayout] || [] },
      activeLayout: name,
    });
    setNewLayoutName("");
  };

  const deleteLayout = (name: string) => {
    if (layoutNames.length <= 1) return;
    const rest = { ...space.layouts };
    delete rest[name];
    const nextActive = space.activeLayout === name ? Object.keys(rest)[0] : space.activeLayout;
    save({ layouts: rest, activeLayout: nextActive });
  };

  const activeWidgets = (space.layouts[space.activeLayout] || []).map((w) => w.i);
  const currentTheme = THEMES_BY_ID[space.theme];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-hidden p-0 sm:max-w-md">
        <SheetHeader className="border-b border-border p-4">
          <SheetTitle>Customize Your Space</SheetTitle>
          <SheetDescription>Unlock more by leveling up. You're level {userLevel}.</SheetDescription>
        </SheetHeader>

        <Tabs defaultValue="background" className="flex h-[calc(100%-5rem)] flex-col">
          <TabsList className="m-3 grid grid-cols-3 gap-1">
            <TabsTrigger value="background" data-testid="tab-background">Scene</TabsTrigger>
            <TabsTrigger value="theme" data-testid="tab-theme">Theme</TabsTrigger>
            <TabsTrigger value="decor" data-testid="tab-decor">Decor</TabsTrigger>
          </TabsList>
          <TabsList className="mx-3 mb-1 grid grid-cols-2 gap-1">
            <TabsTrigger value="widgets" data-testid="tab-widgets">Widgets</TabsTrigger>
            <TabsTrigger value="layouts" data-testid="tab-layouts">Layouts</TabsTrigger>
          </TabsList>

          <ScrollArea className="flex-1 px-3 pb-6">
            {/* Backgrounds */}
            <TabsContent value="background" className="mt-2 grid grid-cols-2 gap-2">
              {BACKGROUNDS.map((bg) => {
                const unlocked = isUnlocked(bg.requiredLevel, userLevel);
                const active = space.background === bg.id;
                return (
                  <button
                    key={bg.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => save({ background: bg.id })}
                    className={`relative rounded-md border p-3 text-left hover-elevate ${active ? "ps-glow-ring border-primary" : "border-border"} ${!unlocked ? "opacity-50" : ""}`}
                    data-testid={`option-background-${bg.id}`}
                  >
                    <div className="mb-1 flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold">{bg.name}</span>
                      {active && <Check className="h-3.5 w-3.5 text-primary" />}
                    </div>
                    <p className="mb-2 text-[10px] leading-tight text-muted-foreground">{bg.description}</p>
                    <div className="flex items-center justify-between gap-1">
                      <RarityBadge rarity={bg.rarity} />
                      {!unlocked && <LockTag level={bg.requiredLevel} />}
                    </div>
                  </button>
                );
              })}
            </TabsContent>

            {/* Themes + custom colors */}
            <TabsContent value="theme" className="mt-2 space-y-4">
              <div className="grid grid-cols-2 gap-2">
                {THEMES.map((t) => {
                  const unlocked = isUnlocked(t.requiredLevel, userLevel);
                  const active = space.theme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => save({ theme: t.id })}
                      className={`relative rounded-md border p-3 text-left hover-elevate ${active ? "ps-glow-ring border-primary" : "border-border"} ${!unlocked ? "opacity-50" : ""}`}
                      data-testid={`option-theme-${t.id}`}
                    >
                      <div className="mb-2 flex items-center gap-1">
                        <span className="h-4 w-4 rounded-full" style={{ background: t.primary ? `hsl(${t.primary})` : "hsl(var(--primary))" }} />
                        <span className="h-4 w-4 rounded-full" style={{ background: t.accent ? `hsl(${t.accent})` : "hsl(var(--chart-2))" }} />
                        <span className="ml-auto text-xs font-semibold">{t.name}</span>
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <RarityBadge rarity={t.rarity} />
                        {!unlocked && <LockTag level={t.requiredLevel} />}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-3 rounded-md border border-border p-3">
                <p className="text-xs font-semibold">Custom Colors</p>
                <p className="text-[11px] text-muted-foreground">Override the theme with your own hue. Leave at theme default to use the {currentTheme?.name ?? "selected"} palette.</p>
                <ColorPicker label="Primary" value={space.primaryColor} fallback={currentTheme?.primary} onChange={(v) => save({ primaryColor: v })} />
                <ColorPicker label="Accent" value={space.accentColor} fallback={currentTheme?.accent} onChange={(v) => save({ accentColor: v })} />
                <ColorPicker label="Glow" value={space.glowColor} fallback={currentTheme?.glow} onChange={(v) => save({ glowColor: v })} />
              </div>
            </TabsContent>

            {/* Decorations */}
            <TabsContent value="decor" className="mt-2 grid grid-cols-2 gap-2">
              {DECORATIONS.map((d) => {
                const unlocked = isUnlocked(d.requiredLevel, userLevel);
                return (
                  <div key={d.id} className={`rounded-md border border-border p-3 ${!unlocked ? "opacity-50" : ""}`}>
                    <div className="mb-1 flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold">{d.name}</span>
                    </div>
                    <p className="mb-2 text-[10px] leading-tight text-muted-foreground">{d.description}</p>
                    <div className="mb-2 flex items-center justify-between gap-1">
                      <RarityBadge rarity={d.rarity} />
                      {!unlocked && <LockTag level={d.requiredLevel} />}
                    </div>
                    {unlocked && (
                      <Button size="sm" variant="outline" className="w-full gap-1" onClick={() => onAddDecoration(d.id)} data-testid={`button-add-decor-${d.id}`}>
                        <Plus className="h-3 w-3" /> Add
                      </Button>
                    )}
                  </div>
                );
              })}
            </TabsContent>

            {/* Widgets */}
            <TabsContent value="widgets" className="mt-2 space-y-2">
              <p className="text-[11px] text-muted-foreground">Toggle widgets on the <strong>{space.activeLayout}</strong> layout. Drag and resize them on the board.</p>
              {WIDGETS.map((w) => {
                const on = activeWidgets.includes(w.id);
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => toggleWidget(w.id)}
                    className={`flex w-full items-center justify-between gap-2 rounded-md border p-3 text-left hover-elevate ${on ? "ps-glow-ring border-primary" : "border-border"}`}
                    data-testid={`toggle-widget-${w.id}`}
                  >
                    <div>
                      <p className="text-xs font-semibold">{w.name}</p>
                      <p className="text-[10px] text-muted-foreground">{w.description}</p>
                    </div>
                    {on ? <Check className="h-4 w-4 text-primary" /> : <Plus className="h-4 w-4 text-muted-foreground" />}
                  </button>
                );
              })}
            </TabsContent>

            {/* Layouts */}
            <TabsContent value="layouts" className="mt-2 space-y-3">
              <p className="text-[11px] text-muted-foreground">Save different arrangements and switch between them anytime.</p>
              {layoutNames.map((name) => {
                const active = space.activeLayout === name;
                return (
                  <div key={name} className={`flex items-center justify-between gap-2 rounded-md border p-3 ${active ? "ps-glow-ring border-primary" : "border-border"}`}>
                    <button type="button" className="flex flex-1 items-center gap-2 text-left" onClick={() => save({ activeLayout: name })} data-testid={`layout-select-${name}`}>
                      {active && <Check className="h-4 w-4 text-primary" />}
                      <span className="text-sm font-semibold">{name}</span>
                    </button>
                    {layoutNames.length > 1 && (
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => deleteLayout(name)} data-testid={`button-delete-layout-${name}`}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                );
              })}
              <div className="flex items-center gap-2">
                <Input value={newLayoutName} onChange={(e) => setNewLayoutName(e.target.value)} placeholder="New layout name" maxLength={40} data-testid="input-new-layout" />
                <Button onClick={addLayout} className="gap-1" data-testid="button-add-layout">
                  <Plus className="h-4 w-4" /> Add
                </Button>
              </div>
            </TabsContent>
          </ScrollArea>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}

function ColorPicker({
  label, value, fallback, onChange,
}: {
  label: string;
  value: string | null;
  fallback: string | null | undefined;
  onChange: (v: string | null) => void;
}) {
  const effective = value ?? fallback ?? "265 85% 60%";
  const [h, s, l] = effective.replace(/%/g, "").split(/\s+/).map(Number);
  const setHue = (hue: number) => onChange(`${Math.round(hue)} ${s || 80}% ${l || 55}%`);
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label className="text-[11px]">{label}</Label>
        <div className="flex items-center gap-2">
          <span className="h-4 w-4 rounded-full border border-border" style={{ background: `hsl(${effective})` }} />
          {value && (
            <Button size="sm" variant="ghost" className="h-6 px-2 text-[10px]" onClick={() => onChange(null)} data-testid={`button-reset-color-${label.toLowerCase()}`}>
              Reset
            </Button>
          )}
        </div>
      </div>
      <Slider
        min={0}
        max={360}
        step={1}
        value={[h || 0]}
        onValueChange={(v) => setHue(v[0])}
        data-testid={`slider-color-${label.toLowerCase()}`}
      />
    </div>
  );
}
