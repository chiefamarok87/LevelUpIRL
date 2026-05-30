import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import {
  ChevronLeft, Coins, ShoppingBag, Palette, Package, Pencil, Check,
  Shuffle, FlipHorizontal2, ZoomIn, ZoomOut, Save, Search, Lock, RotateCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import * as guestStorage from "@/lib/guestStorage";
import AvatarDisplay from "@/components/AvatarDisplay";
import Header from "@/components/Header";
import {
  COSMETICS, resolveAppearance,
  SKIN_TONES, HAIR_COLORS, EYE_COLORS, HAIR_STYLES, EYE_STYLES,
  EYEBROW_STYLES, NOSE_STYLES, MOUTH_STYLES, FACIAL_HAIR, BODY_TYPES, HEIGHTS,
  RARITY_META, RARITY_ORDER,
  type CosmeticItem, type CosmeticLayer, type Rarity, type NamedOption,
} from "@shared/avatarCatalog";

// ── Types ─────────────────────────────────────────────────────────────
interface AvatarConfig {
  avatarName: string;
  bodyType: string; height: string; skinTone: string;
  hairStyle: string; hairColor: string; eyeColor: string;
  eyeStyle: string; eyebrowStyle: string; noseStyle: string; mouthStyle: string; facialHair: string;
  equippedTop: string | null; equippedBottom: string | null; equippedFootwear: string | null;
  equippedHeadwear: string | null; equippedAccessory: string | null; equippedMask: string | null;
  equippedBack: string | null; equippedEffect: string | null; equippedEmote: string | null;
}

const SLOT_OF: Record<CosmeticLayer, keyof AvatarConfig> = {
  top: "equippedTop", bottom: "equippedBottom", footwear: "equippedFootwear",
  headwear: "equippedHeadwear", accessory: "equippedAccessory", mask: "equippedMask",
  back: "equippedBack", effect: "equippedEffect", emote: "equippedEmote",
};

const LAYER_TABS: { id: CosmeticLayer | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "top", label: "Tops" },
  { id: "bottom", label: "Bottoms" },
  { id: "footwear", label: "Footwear" },
  { id: "headwear", label: "Headwear" },
  { id: "accessory", label: "Accessories" },
  { id: "mask", label: "Masks" },
  { id: "back", label: "Back" },
  { id: "effect", label: "Effects" },
  { id: "emote", label: "Emotes" },
];

const SKIN_SWATCHES = SKIN_TONES.filter(t => t.id.startsWith("tone-"));

// ── Small UI helpers ──────────────────────────────────────────────────
function RarityBadge({ rarity }: { rarity: Rarity }) {
  const m = RARITY_META[rarity];
  return (
    <Badge
      variant="outline"
      className="text-xs no-default-active-elevate"
      style={{ color: m.hex, borderColor: `${m.hex}66`, backgroundColor: `${m.hex}1a` }}
    >
      {m.label}
    </Badge>
  );
}

function ColorSwatch({ hex, selected, onClick, title, size = 9, testId }: {
  hex: string; selected: boolean; onClick: () => void; title: string; size?: number; testId: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      data-testid={testId}
      className={`rounded-full border-2 transition-transform hover:scale-110 ${
        selected ? "border-primary scale-110 ring-2 ring-primary/30" : "border-border"
      }`}
      style={{ backgroundColor: hex, width: size * 4, height: size * 4 }}
    />
  );
}

function OptionGrid({ options, value, onSelect, prefix }: {
  options: NamedOption[]; value: string; onSelect: (id: string) => void; prefix: string;
}) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {options.map(o => (
        <button
          key={o.id}
          type="button"
          onClick={() => onSelect(o.id)}
          data-testid={`button-${prefix}-${o.id}`}
          className={`py-2 px-3 rounded-md border text-sm font-medium ${
            value === o.id ? "border-primary bg-primary/15 text-primary" : "border-border hover-elevate"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-sm font-semibold mb-3">{title}</h3>
      {children}
    </div>
  );
}

// ── Guest Avatar Page ─────────────────────────────────────────────────
function GuestAvatarPage() {
  const { toast } = useToast();
  const [config, setConfig] = useState<AvatarConfig>(() => guestStorage.getGuestAvatarConfig() as AvatarConfig);
  const [user, setUser] = useState(() => guestStorage.getGuestUser());
  const [ownedIds, setOwnedIds] = useState<string[]>(() => guestStorage.getGuestOwnedItems());

  const persist = (updates: Partial<AvatarConfig>) => {
    setConfig(prev => {
      const next = { ...prev, ...updates };
      guestStorage.saveGuestAvatarConfig(next);
      return next;
    });
  };

  const buyItem = (item: CosmeticItem) => {
    if (user.gold < item.goldCost) {
      toast({ title: "Not enough Level Coins!", description: `You need ${item.goldCost - user.gold} more.`, variant: "destructive" });
      return;
    }
    try {
      const { user: u, items } = guestStorage.guestPurchaseItem(item.id, item.goldCost);
      setUser(u);
      setOwnedIds(items);
      toast({ title: `${item.name} unlocked!`, description: "Equip it from your Wardrobe." });
    } catch {
      toast({ title: "Purchase failed", variant: "destructive" });
    }
  };

  return (
    <AvatarPageLayout
      config={config} gold={user.gold} userLevel={user.currentLevel} ownedIds={ownedIds}
      onPersist={persist} onBuyItem={buyItem} isPurchasing={false} isSaving={false}
    />
  );
}

// ── Authenticated Avatar Page ─────────────────────────────────────────
function AuthAvatarPage() {
  const { toast } = useToast();
  const { data: serverConfig, isLoading } = useQuery<AvatarConfig>({ queryKey: ['/api/avatar/config'] });
  const { data: userItemsData = [] } = useQuery<{ itemId: string }[]>({ queryKey: ['/api/avatar/items'] });
  const { data: userData } = useQuery<any>({ queryKey: ['/api/auth/user'] });

  const [draft, setDraft] = useState<AvatarConfig | null>(null);
  useEffect(() => {
    if (serverConfig && !draft) setDraft(serverConfig);
  }, [serverConfig, draft]);

  const config = draft ?? serverConfig ?? null;
  const gold = userData?.gold ?? 0;
  const userLevel = userData?.currentLevel ?? 1;
  const ownedIds = userItemsData.map(i => i.itemId);

  const saveMutation = useMutation({
    mutationFn: async (updates: Partial<AvatarConfig>) => {
      const res = await apiRequest('PUT', '/api/avatar/config', updates);
      return res.json();
    },
    onSuccess: (saved: AvatarConfig) => {
      setDraft(saved);
      queryClient.setQueryData(['/api/avatar/config'], saved);
    },
    onError: (e: any) => {
      // Roll back optimistic draft to the server's truth.
      setDraft(null);
      queryClient.invalidateQueries({ queryKey: ['/api/avatar/config'] });
      toast({ title: e?.message || "Couldn't save changes", variant: "destructive" });
    },
  });

  const purchaseMutation = useMutation({
    mutationFn: async (itemId: string) => {
      const res = await apiRequest('POST', `/api/avatar/shop/${itemId}/buy`);
      return res.json();
    },
    onSuccess: (_data, itemId) => {
      queryClient.invalidateQueries({ queryKey: ['/api/avatar/items'] });
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      const item = COSMETICS.find(i => i.id === itemId);
      toast({ title: `${item?.name} unlocked!`, description: "Equip it from your Wardrobe." });
    },
    onError: (e: any) => toast({ title: e.message || "Purchase failed", variant: "destructive" }),
  });

  const persist = (updates: Partial<AvatarConfig>) => {
    setDraft(prev => (prev ? { ...prev, ...updates } : prev));
    saveMutation.mutate(updates);
  };

  const buyItem = (item: CosmeticItem) => {
    if (gold < item.goldCost) {
      toast({ title: "Not enough Level Coins!", description: `You need ${item.goldCost - gold} more.`, variant: "destructive" });
      return;
    }
    purchaseMutation.mutate(item.id);
  };

  if (isLoading || !config) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-12 h-12 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <AvatarPageLayout
      config={config} gold={gold} userLevel={userLevel} ownedIds={ownedIds}
      onPersist={persist} onBuyItem={buyItem}
      isPurchasing={purchaseMutation.isPending} isSaving={saveMutation.isPending}
    />
  );
}

// ── Shared Layout ─────────────────────────────────────────────────────
interface LayoutProps {
  config: AvatarConfig;
  gold: number;
  userLevel: number;
  ownedIds: string[];
  onPersist: (updates: Partial<AvatarConfig>) => void;
  onBuyItem: (item: CosmeticItem) => void;
  isPurchasing: boolean;
  isSaving: boolean;
}

function AvatarPageLayout({
  config, gold, userLevel, ownedIds, onPersist, onBuyItem, isPurchasing, isSaving,
}: LayoutProps) {
  const { toast } = useToast();
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(config.avatarName);
  const [flip, setFlip] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [search, setSearch] = useState("");
  const [layerFilter, setLayerFilter] = useState<CosmeticLayer | "all">("all");
  const [rarityFilter, setRarityFilter] = useState<Rarity | "all">("all");

  useEffect(() => { setNameInput(config.avatarName); }, [config.avatarName]);

  const appearance = useMemo(() => resolveAppearance(config), [config]);

  // ── Ownership helpers ──
  const isOwned = (item: CosmeticItem) =>
    item.unlockMethod === "free" ||
    ownedIds.includes(item.id) ||
    (item.unlockMethod === "level" && userLevel >= item.requiredLevel);
  const isLocked = (item: CosmeticItem) =>
    item.unlockMethod === "level" && userLevel < item.requiredLevel;
  const canAfford = (item: CosmeticItem) =>
    item.unlockMethod === "coins" && gold >= item.goldCost;
  const isEquipped = (item: CosmeticItem) => config[SLOT_OF[item.category]] === item.id;

  const equipItem = (item: CosmeticItem) => {
    const slot = SLOT_OF[item.category];
    const already = config[slot] === item.id;
    onPersist({ [slot]: already ? null : item.id } as Partial<AvatarConfig>);
    toast({ title: already ? `${item.name} unequipped` : `${item.name} equipped!` });
  };

  const saveName = () => {
    onPersist({ avatarName: nameInput || "Hero" });
    setEditingName(false);
  };

  const saveOutfit = () => {
    onPersist({ ...config });
    toast({ title: "Outfit saved!", description: "Your look is locked in." });
  };

  const randomize = () => {
    const pick = (arr: { id: string }[]) => arr[Math.floor(Math.random() * arr.length)].id;
    const randOwned = (cat: CosmeticLayer): string | null => {
      const owned = COSMETICS.filter(i => i.category === cat && isOwned(i));
      return owned.length ? owned[Math.floor(Math.random() * owned.length)].id : null;
    };
    onPersist({
      bodyType: pick(BODY_TYPES), height: pick(HEIGHTS), skinTone: pick(SKIN_SWATCHES),
      hairStyle: pick(HAIR_STYLES), hairColor: pick(HAIR_COLORS),
      eyeColor: pick(EYE_COLORS), eyeStyle: pick(EYE_STYLES),
      eyebrowStyle: pick(EYEBROW_STYLES), noseStyle: pick(NOSE_STYLES),
      mouthStyle: pick(MOUTH_STYLES), facialHair: pick(FACIAL_HAIR),
      equippedTop: randOwned("top"), equippedBottom: randOwned("bottom"), equippedFootwear: randOwned("footwear"),
      equippedHeadwear: randOwned("headwear"), equippedAccessory: randOwned("accessory"),
      equippedBack: randOwned("back"), equippedEffect: randOwned("effect"),
    });
    toast({ title: "Randomized!" });
  };

  // ── Filtering ──
  const matchesFilters = (item: CosmeticItem) => {
    if (layerFilter !== "all" && item.category !== layerFilter) return false;
    if (rarityFilter !== "all" && item.rarity !== rarityFilter) return false;
    if (search && !item.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  };

  const shopList = COSMETICS.filter(matchesFilters);
  const ownedList = COSMETICS.filter(i => isOwned(i) && matchesFilters(i));

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 md:px-6 py-8 max-w-5xl">
        {/* Back nav */}
        <div className="flex items-center gap-3 mb-6 flex-wrap">
          <Link href="/">
            <Button size="icon" variant="ghost" data-testid="button-back-home">
              <ChevronLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold font-display">Avatar Builder</h1>
            <p className="text-sm text-muted-foreground">Your mini-self — dress it up, level it up</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left: Avatar preview */}
          <div className="space-y-4">
            <Card className="p-6 flex flex-col items-center gap-4">
              <div className="w-full flex items-center justify-center overflow-hidden rounded-md bg-gradient-to-b from-muted/20 to-transparent py-2" style={{ minHeight: 290 }}>
                <div
                  className="transition-transform"
                  style={{ transform: `rotate(${rotation}deg) scaleX(${flip ? -1 : 1}) scale(${zoom})`, transformOrigin: "center" }}
                  data-testid="avatar-preview"
                >
                  <AvatarDisplay appearance={appearance} size="xl" />
                </div>
              </div>

              {/* Preview controls */}
              <div className="flex items-center justify-center gap-2 flex-wrap">
                <Button size="icon" variant="outline" onClick={() => setFlip(f => !f)} data-testid="button-flip">
                  <FlipHorizontal2 className="w-4 h-4" />
                </Button>
                <Button size="icon" variant="outline" onClick={() => setRotation(r => (r + 90) % 360)} data-testid="button-rotate">
                  <RotateCw className="w-4 h-4" />
                </Button>
                <Button size="icon" variant="outline" onClick={() => setZoom(z => Math.max(0.7, +(z - 0.15).toFixed(2)))} data-testid="button-zoom-out">
                  <ZoomOut className="w-4 h-4" />
                </Button>
                <Button size="icon" variant="outline" onClick={() => setZoom(z => Math.min(1.6, +(z + 0.15).toFixed(2)))} data-testid="button-zoom-in">
                  <ZoomIn className="w-4 h-4" />
                </Button>
                <Button size="icon" variant="outline" onClick={randomize} data-testid="button-randomize">
                  <Shuffle className="w-4 h-4" />
                </Button>
              </div>

              {/* Avatar name */}
              {editingName ? (
                <div className="flex gap-2 w-full">
                  <Input value={nameInput} onChange={e => setNameInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && saveName()}
                    className="text-center font-bold" maxLength={20} autoFocus
                    data-testid="input-avatar-name" />
                  <Button size="icon" onClick={saveName} data-testid="button-save-name">
                    <Check className="w-4 h-4" />
                  </Button>
                </div>
              ) : (
                <button
                  className="flex items-center gap-2 group hover-elevate rounded-md px-3 py-1"
                  onClick={() => setEditingName(true)}
                  data-testid="button-edit-name"
                >
                  <span className="text-xl font-bold font-display">{config.avatarName}</span>
                  <Pencil className="w-3.5 h-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>
              )}

              {/* Level Coins balance */}
              <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-yellow-500/10 border border-yellow-500/30">
                <Coins className="w-4 h-4 text-yellow-400" />
                <span className="font-mono font-bold text-yellow-400" data-testid="text-coins-balance">{gold}</span>
                <span className="text-xs text-muted-foreground">Level Coins</span>
              </div>

              <Button className="w-full gap-2" onClick={saveOutfit} disabled={isSaving} data-testid="button-save-outfit">
                <Save className="w-4 h-4" /> {isSaving ? "Saving..." : "Save Outfit"}
              </Button>

              <p className="text-xs text-muted-foreground text-center">
                Earn Level Coins by completing quests, logging moods, and finishing time blocks
              </p>
            </Card>

            {/* Equipped summary */}
            <Card className="p-4">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Currently Equipped</h3>
              <div className="space-y-2">
                {(Object.keys(SLOT_OF) as CosmeticLayer[]).map(cat => {
                  const equippedId = config[SLOT_OF[cat]];
                  const item = COSMETICS.find(i => i.id === equippedId);
                  return (
                    <div key={cat} className="flex items-center justify-between gap-2 text-sm">
                      <span className="text-muted-foreground capitalize">{cat}</span>
                      {item ? (
                        <span className="font-medium" style={{ color: item.color }} data-testid={`text-equipped-${cat}`}>{item.name}</span>
                      ) : (
                        <span className="text-muted-foreground/50 text-xs">none</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>

          {/* Right: Tabs */}
          <div className="lg:col-span-2">
            <Tabs defaultValue="look">
              <TabsList className="w-full mb-6">
                <TabsTrigger value="look" className="flex-1 gap-2" data-testid="tab-look">
                  <Palette className="w-4 h-4" /> Look
                </TabsTrigger>
                <TabsTrigger value="wardrobe" className="flex-1 gap-2" data-testid="tab-wardrobe">
                  <Package className="w-4 h-4" /> Wardrobe
                  {ownedIds.length > 0 && <Badge className="ml-1 text-xs px-1.5 py-0">{ownedIds.length}</Badge>}
                </TabsTrigger>
                <TabsTrigger value="shop" className="flex-1 gap-2" data-testid="tab-shop">
                  <ShoppingBag className="w-4 h-4" /> Shop
                </TabsTrigger>
              </TabsList>

              {/* ── Look Tab ── */}
              <TabsContent value="look" className="space-y-6">
                <Section title="Body Type">
                  <OptionGrid options={BODY_TYPES} value={config.bodyType} onSelect={id => onPersist({ bodyType: id })} prefix="body" />
                </Section>

                <Section title="Height">
                  <OptionGrid options={HEIGHTS} value={config.height} onSelect={id => onPersist({ height: id })} prefix="height" />
                </Section>

                <Section title="Skin Tone">
                  <div className="flex gap-2 flex-wrap">
                    {SKIN_SWATCHES.map(s => (
                      <ColorSwatch key={s.id} hex={s.hex} title={s.label} size={9}
                        selected={config.skinTone === s.id}
                        onClick={() => onPersist({ skinTone: s.id })}
                        testId={`button-skin-${s.id}`} />
                    ))}
                  </div>
                </Section>

                <Section title="Hair Style">
                  <OptionGrid options={HAIR_STYLES} value={config.hairStyle} onSelect={id => onPersist({ hairStyle: id })} prefix="hairstyle" />
                </Section>

                <Section title="Hair Color">
                  <div className="flex gap-2 flex-wrap">
                    {HAIR_COLORS.map(c => (
                      <ColorSwatch key={c.id} hex={c.hex} title={c.label} size={9}
                        selected={config.hairColor === c.id}
                        onClick={() => onPersist({ hairColor: c.id })}
                        testId={`button-haircolor-${c.id}`} />
                    ))}
                  </div>
                </Section>

                <Section title="Facial Hair">
                  <OptionGrid options={FACIAL_HAIR} value={config.facialHair} onSelect={id => onPersist({ facialHair: id })} prefix="facialhair" />
                </Section>

                <Section title="Eye Color">
                  <div className="flex gap-2 flex-wrap">
                    {EYE_COLORS.map(c => (
                      <ColorSwatch key={c.id} hex={c.hex} title={c.label} size={9}
                        selected={config.eyeColor === c.id}
                        onClick={() => onPersist({ eyeColor: c.id })}
                        testId={`button-eyecolor-${c.id}`} />
                    ))}
                  </div>
                </Section>

                <Section title="Eye Shape">
                  <OptionGrid options={EYE_STYLES} value={config.eyeStyle} onSelect={id => onPersist({ eyeStyle: id })} prefix="eyestyle" />
                </Section>

                <Section title="Eyebrows">
                  <OptionGrid options={EYEBROW_STYLES} value={config.eyebrowStyle} onSelect={id => onPersist({ eyebrowStyle: id })} prefix="brow" />
                </Section>

                <Section title="Nose">
                  <OptionGrid options={NOSE_STYLES} value={config.noseStyle} onSelect={id => onPersist({ noseStyle: id })} prefix="nose" />
                </Section>

                <Section title="Mouth">
                  <OptionGrid options={MOUTH_STYLES} value={config.mouthStyle} onSelect={id => onPersist({ mouthStyle: id })} prefix="mouth" />
                </Section>
              </TabsContent>

              {/* ── Wardrobe Tab ── */}
              <TabsContent value="wardrobe" className="space-y-4">
                <FilterBar
                  layerFilter={layerFilter} setLayerFilter={setLayerFilter}
                  rarityFilter={rarityFilter} setRarityFilter={setRarityFilter}
                  search={search} setSearch={setSearch}
                  testPrefix="wardrobe"
                />
                {ownedList.length === 0 ? (
                  <div className="text-center py-10 text-muted-foreground">
                    <Package className="w-10 h-10 mx-auto mb-3 opacity-30" />
                    <p className="text-sm">No items here yet. Visit the Shop to unlock gear!</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {ownedList.map(item => (
                      <CosmeticCard
                        key={item.id} item={item}
                        equipped={isEquipped(item)}
                        onEquip={() => equipItem(item)}
                        testId={`wardrobe-item-${item.id}`}
                      />
                    ))}
                  </div>
                )}
              </TabsContent>

              {/* ── Shop Tab ── */}
              <TabsContent value="shop" className="space-y-4">
                <FilterBar
                  layerFilter={layerFilter} setLayerFilter={setLayerFilter}
                  rarityFilter={rarityFilter} setRarityFilter={setRarityFilter}
                  search={search} setSearch={setSearch}
                  testPrefix="shop"
                />
                {shopList.length === 0 ? (
                  <div className="text-center py-10 text-muted-foreground">
                    <Search className="w-10 h-10 mx-auto mb-3 opacity-30" />
                    <p className="text-sm">No items match your filters.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {shopList.map(item => {
                      const owned = isOwned(item);
                      const locked = isLocked(item);
                      const afford = canAfford(item);
                      return (
                        <CosmeticCard
                          key={item.id} item={item}
                          equipped={isEquipped(item)}
                          owned={owned} locked={locked} afford={afford}
                          requiredLevel={item.requiredLevel}
                          onEquip={() => equipItem(item)}
                          onBuy={() => onBuyItem(item)}
                          isPurchasing={isPurchasing}
                          testId={`shop-item-${item.id}`}
                        />
                      );
                    })}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </main>
    </div>
  );
}

// ── Filter bar (category + rarity + search) ───────────────────────────
function FilterBar({
  layerFilter, setLayerFilter, rarityFilter, setRarityFilter, search, setSearch, testPrefix,
}: {
  layerFilter: CosmeticLayer | "all"; setLayerFilter: (v: CosmeticLayer | "all") => void;
  rarityFilter: Rarity | "all"; setRarityFilter: (v: Rarity | "all") => void;
  search: string; setSearch: (v: string) => void; testPrefix: string;
}) {
  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search items..."
          className="pl-9"
          data-testid={`input-search-${testPrefix}`}
        />
      </div>
      <div className="flex gap-2 flex-wrap">
        {LAYER_TABS.map(t => (
          <Button key={t.id} size="sm" variant={layerFilter === t.id ? "default" : "outline"}
            onClick={() => setLayerFilter(t.id)}
            data-testid={`filter-${testPrefix}-${t.id}`}>
            {t.label}
          </Button>
        ))}
      </div>
      <div className="flex gap-2 flex-wrap">
        <Button size="sm" variant={rarityFilter === "all" ? "default" : "outline"}
          onClick={() => setRarityFilter("all")}
          data-testid={`rarity-${testPrefix}-all`}>
          All Rarities
        </Button>
        {RARITY_ORDER.map(r => (
          <Button key={r} size="sm" variant={rarityFilter === r ? "default" : "outline"}
            onClick={() => setRarityFilter(r)}
            data-testid={`rarity-${testPrefix}-${r}`}>
            <span className="w-2 h-2 rounded-full mr-1.5" style={{ backgroundColor: RARITY_META[r].hex }} />
            {RARITY_META[r].label}
          </Button>
        ))}
      </div>
    </div>
  );
}

// ── Cosmetic card (shared by wardrobe + shop) ─────────────────────────
function CosmeticCard({
  item, equipped, owned, locked, afford, requiredLevel, onEquip, onBuy, isPurchasing, testId,
}: {
  item: CosmeticItem;
  equipped: boolean;
  owned?: boolean;
  locked?: boolean;
  afford?: boolean;
  requiredLevel?: number;
  onEquip: () => void;
  onBuy?: () => void;
  isPurchasing?: boolean;
  testId: string;
}) {
  const m = RARITY_META[item.rarity];
  const ownedResolved = owned ?? true; // wardrobe always owned
  return (
    <Card
      className={`p-3 flex flex-col gap-2 ${equipped ? "border-primary/50 bg-primary/5" : ""}`}
      style={item.rarity !== "common" && ownedResolved ? { boxShadow: `0 0 0 1px ${m.hex}33` } : undefined}
      data-testid={testId}
    >
      <div className="w-14 h-14 rounded-md flex items-center justify-center mx-auto relative"
        style={{ backgroundColor: `${item.color}22`, border: `2px solid ${item.color}60` }}>
        <div className="w-7 h-7 rounded-sm" style={{ backgroundColor: item.color }} />
        {locked && (
          <div className="absolute inset-0 rounded-md bg-background/70 flex items-center justify-center">
            <Lock className="w-5 h-5 text-muted-foreground" />
          </div>
        )}
      </div>

      <div className="text-center space-y-1">
        <p className="text-xs font-semibold leading-tight">{item.name}</p>
        <p className="text-xs text-muted-foreground leading-tight line-clamp-2">{item.description}</p>
        <div className="flex justify-center"><RarityBadge rarity={item.rarity} /></div>
      </div>

      {ownedResolved ? (
        <Button size="sm" variant={equipped ? "default" : "outline"} className="w-full text-xs"
          onClick={onEquip}
          data-testid={`button-equip-${item.id}`}>
          {equipped ? "Equipped" : "Equip"}
        </Button>
      ) : locked ? (
        <Button size="sm" variant="outline" className="w-full text-xs" disabled
          data-testid={`button-locked-${item.id}`}>
          Reach Lv {requiredLevel}
        </Button>
      ) : (
        <>
          <div className="flex items-center gap-1 justify-center text-sm">
            <Coins className="w-3.5 h-3.5 text-yellow-400" />
            <span className={`font-mono font-bold ${afford ? "text-yellow-400" : "text-destructive"}`}>
              {item.goldCost}
            </span>
          </div>
          <Button size="sm" className="w-full text-xs" disabled={!afford || isPurchasing}
            onClick={onBuy}
            data-testid={`button-buy-${item.id}`}>
            {afford ? "Buy" : "Need more Coins"}
          </Button>
        </>
      )}
    </Card>
  );
}

// ── Export ────────────────────────────────────────────────────────────
export default function AvatarPage() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <AuthAvatarPage /> : <GuestAvatarPage />;
}
