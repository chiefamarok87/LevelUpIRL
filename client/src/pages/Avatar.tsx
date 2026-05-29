import { useState, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { ChevronLeft, Coins, ShoppingBag, Palette, Package, Pencil, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import * as guestStorage from "@/lib/guestStorage";
import AvatarDisplay, { type AvatarAppearance } from "@/components/AvatarDisplay";
import Header from "@/components/Header";

// ── Types ─────────────────────────────────────────────────────────────
interface ShopItem {
  id: string; name: string; description: string; category: string;
  goldCost: number; rarity: string; color: string;
}
interface AvatarConfig {
  skinTone: string; hairStyle: string; hairColor: string; eyeColor: string;
  avatarName: string;
  equippedHelmet:    string | null;
  equippedArmor:     string | null;
  equippedWeapon:    string | null;
  equippedCape:      string | null;
  equippedAccessory: string | null;
  equippedShirt:     string | null;
  equippedPants:     string | null;
  equippedFace:      string | null;
  equippedEmote:     string | null;
}

// ── Constants ─────────────────────────────────────────────────────────
const SKIN_TONES = [
  { id: "light",  label: "Light",  hex: "#FDBF8B" },
  { id: "tan",    label: "Tan",    hex: "#DEB887" },
  { id: "medium", label: "Medium", hex: "#C68642" },
  { id: "brown",  label: "Brown",  hex: "#8D5524" },
  { id: "dark",   label: "Dark",   hex: "#4B2C0B" },
];

const HAIR_STYLES = [
  { id: "short",  label: "Short"   },
  { id: "medium", label: "Medium"  },
  { id: "long",   label: "Long"    },
  { id: "buzz",   label: "Buzz Cut"},
  { id: "mohawk", label: "Mohawk"  },
  { id: "bun",    label: "Bun"     },
];

const HAIR_COLORS = [
  { id: "black",  hex: "#1A1A2E" },
  { id: "brown",  hex: "#6B3A2A" },
  { id: "blonde", hex: "#E8D44D" },
  { id: "red",    hex: "#C0392B" },
  { id: "blue",   hex: "#2980B9" },
  { id: "green",  hex: "#27AE60" },
  { id: "white",  hex: "#ECF0F1" },
  { id: "purple", hex: "#8E44AD" },
];

const EYE_COLORS = [
  { id: "brown", hex: "#6B3A2A" },
  { id: "blue",  hex: "#2980B9" },
  { id: "green", hex: "#27AE60" },
  { id: "hazel", hex: "#8B6914" },
  { id: "amber", hex: "#D4AC0D" },
  { id: "gray",  hex: "#7F8C8D" },
];

const RARITY_STYLE: Record<string, { label: string; className: string }> = {
  common:    { label: "Common",    className: "border-muted text-muted-foreground bg-muted/20" },
  rare:      { label: "Rare",      className: "border-blue-500/40 text-blue-400 bg-blue-500/10" },
  epic:      { label: "Epic",      className: "border-purple-500/40 text-purple-400 bg-purple-500/10" },
  legendary: { label: "Legendary", className: "border-yellow-500/40 text-yellow-400 bg-yellow-500/10" },
};

const CATEGORY_SLOT: Record<string, keyof AvatarConfig> = {
  helmet:    "equippedHelmet",
  armor:     "equippedArmor",
  weapon:    "equippedWeapon",
  cape:      "equippedCape",
  accessory: "equippedAccessory",
  shirt:     "equippedShirt",
  pants:     "equippedPants",
  face:      "equippedFace",
  emote:     "equippedEmote",
};

const CATEGORIES = ["all", "helmet", "armor", "weapon", "cape", "accessory", "shirt", "pants", "face", "emote"];

function getFaceType(itemId: string | null): "glasses" | "shades" | "earrings" | "goggles" | null {
  if (!itemId) return null;
  if (itemId.startsWith("fa-glasses")) return "glasses";
  if (itemId.startsWith("fa-shades"))  return "shades";
  if (itemId.startsWith("fa-ear"))     return "earrings";
  if (itemId.startsWith("fa-goggles")) return "goggles";
  return null;
}

function getEmoteType(itemId: string | null): string | null {
  if (!itemId) return null;
  if (itemId.startsWith("e-")) return itemId.slice(2);
  return null;
}

function resolveAppearance(config: AvatarConfig, shopItems: ShopItem[]): AvatarAppearance {
  const find = (id: string | null) => shopItems.find(i => i.id === id);
  return {
    skinTone: config.skinTone as AvatarAppearance["skinTone"],
    hairStyle: config.hairStyle as AvatarAppearance["hairStyle"],
    hairColor: config.hairColor as AvatarAppearance["hairColor"],
    eyeColor:  config.eyeColor  as AvatarAppearance["eyeColor"],
    helmetColor:    find(config.equippedHelmet)?.color    ?? null,
    armorColor:     find(config.equippedArmor)?.color     ?? null,
    weaponColor:    find(config.equippedWeapon)?.color    ?? null,
    capeColor:      find(config.equippedCape)?.color      ?? null,
    accessoryColor: find(config.equippedAccessory)?.color ?? null,
    shirtColor:     find(config.equippedShirt)?.color     ?? null,
    pantsColor:     find(config.equippedPants)?.color     ?? null,
    faceType:       getFaceType(config.equippedFace),
    faceColor:      find(config.equippedFace)?.color      ?? null,
    emote:          getEmoteType(config.equippedEmote),
  };
}

// ── Guest Avatar Page ─────────────────────────────────────────────────
function GuestAvatarPage() {
  const { toast } = useToast();
  const [config, setConfig] = useState<AvatarConfig>(() => guestStorage.getGuestAvatarConfig() as AvatarConfig);
  const [gold, setGold] = useState(() => guestStorage.getGuestUser().gold || 0);
  const [ownedIds, setOwnedIds] = useState<string[]>(() => guestStorage.getGuestOwnedItems());
  const [shopFilter, setShopFilter] = useState("all");
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(config.avatarName);

  const { data: shopItems = [] } = useQuery<ShopItem[]>({ queryKey: ['/api/avatar/shop'], enabled: false,
    initialData: [] });
  // For guests, use hardcoded shop items fetched from a public endpoint
  const { data: shopData = [] } = useQuery<ShopItem[]>({ queryKey: ['/api/avatar/shop'] });

  const appearance = resolveAppearance(config, shopData);

  const updateConfig = (updates: Partial<AvatarConfig>) => {
    const next = { ...config, ...updates };
    setConfig(next);
    guestStorage.saveGuestAvatarConfig(next);
  };

  const buyItem = (item: ShopItem) => {
    if (gold < item.goldCost) { toast({ title: "Not enough gold!", description: `You need ${item.goldCost - gold} more gold.`, variant: "destructive" }); return; }
    try {
      const { user, items } = guestStorage.guestPurchaseItem(item.id, item.goldCost);
      setGold(user.gold);
      setOwnedIds(items);
      toast({ title: `${item.name} unlocked!`, description: "Head to Wardrobe to equip it." });
    } catch { toast({ title: "Purchase failed", variant: "destructive" }); }
  };

  const equipItem = (item: ShopItem) => {
    const slot = CATEGORY_SLOT[item.category];
    const alreadyEquipped = config[slot] === item.id;
    updateConfig({ [slot]: alreadyEquipped ? null : item.id });
    toast({ title: alreadyEquipped ? `${item.name} unequipped` : `${item.name} equipped!` });
  };

  return <AvatarPageLayout
    config={config} appearance={appearance} gold={gold} ownedIds={ownedIds}
    shopItems={shopData} shopFilter={shopFilter} setShopFilter={setShopFilter}
    editingName={editingName} setEditingName={setEditingName}
    nameInput={nameInput} setNameInput={setNameInput}
    onSaveName={() => { updateConfig({ avatarName: nameInput }); setEditingName(false); }}
    onUpdateAppearance={updateConfig}
    onBuyItem={buyItem}
    onEquipItem={equipItem}
    isPurchasing={false}
    isSaving={false}
  />;
}

// ── Authenticated Avatar Page ─────────────────────────────────────────
function AuthAvatarPage() {
  const { toast } = useToast();
  const [shopFilter, setShopFilter] = useState("all");
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState("");

  const { data: config, isLoading: configLoading } = useQuery<AvatarConfig>({
    queryKey: ['/api/avatar/config'],
    onSuccess: (data) => { if (!nameInput) setNameInput(data.avatarName); },
  } as any);

  const { data: shopItems = [] } = useQuery<ShopItem[]>({ queryKey: ['/api/avatar/shop'] });
  const { data: userItemsData = [] } = useQuery<{ itemId: string }[]>({ queryKey: ['/api/avatar/items'] });
  const { data: userData } = useQuery<any>({ queryKey: ['/api/auth/user'] });

  const gold = userData?.gold ?? 0;
  const ownedIds = userItemsData.map((i: any) => i.itemId);

  const saveMutation = useMutation({
    mutationFn: async (updates: Partial<AvatarConfig>) => {
      const res = await apiRequest('PUT', '/api/avatar/config', updates);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/avatar/config'] });
      toast({ title: "Avatar saved!" });
    },
  });

  const purchaseMutation = useMutation({
    mutationFn: async (itemId: string) => {
      const res = await apiRequest('POST', `/api/avatar/shop/${itemId}/buy`);
      return res.json();
    },
    onSuccess: (data, itemId) => {
      queryClient.invalidateQueries({ queryKey: ['/api/avatar/items'] });
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      const item = shopItems.find((i: ShopItem) => i.id === itemId);
      toast({ title: `${item?.name} unlocked!`, description: "Go to Wardrobe to equip it." });
    },
    onError: (e: any) => toast({ title: e.message || "Purchase failed", variant: "destructive" }),
  });

  const equipMutation = useMutation({
    mutationFn: async (updates: Partial<AvatarConfig>) => {
      const res = await apiRequest('PUT', '/api/avatar/config', updates);
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['/api/avatar/config'] }),
  });

  if (configLoading || !config) return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="w-12 h-12 border-2 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );

  const appearance = resolveAppearance(config, shopItems);

  const onUpdateAppearance = (updates: Partial<AvatarConfig>) => saveMutation.mutate(updates);
  const onBuyItem = (item: ShopItem) => purchaseMutation.mutate(item.id);
  const onEquipItem = (item: ShopItem) => {
    const slot = CATEGORY_SLOT[item.category];
    const alreadyEquipped = config[slot] === item.id;
    equipMutation.mutate({ [slot]: alreadyEquipped ? null : item.id });
    toast({ title: alreadyEquipped ? `${item.name} unequipped` : `${item.name} equipped!` });
  };

  return <AvatarPageLayout
    config={config} appearance={appearance} gold={gold} ownedIds={ownedIds}
    shopItems={shopItems} shopFilter={shopFilter} setShopFilter={setShopFilter}
    editingName={editingName} setEditingName={setEditingName}
    nameInput={nameInput || config.avatarName} setNameInput={setNameInput}
    onSaveName={() => { saveMutation.mutate({ avatarName: nameInput }); setEditingName(false); }}
    onUpdateAppearance={onUpdateAppearance}
    onBuyItem={onBuyItem}
    onEquipItem={onEquipItem}
    isPurchasing={purchaseMutation.isPending}
    isSaving={saveMutation.isPending}
  />;
}

// ── Shared Layout ─────────────────────────────────────────────────────
interface LayoutProps {
  config: AvatarConfig;
  appearance: AvatarAppearance;
  gold: number;
  ownedIds: string[];
  shopItems: ShopItem[];
  shopFilter: string;
  setShopFilter: (v: string) => void;
  editingName: boolean;
  setEditingName: (v: boolean) => void;
  nameInput: string;
  setNameInput: (v: string) => void;
  onSaveName: () => void;
  onUpdateAppearance: (updates: Partial<AvatarConfig>) => void;
  onBuyItem: (item: ShopItem) => void;
  onEquipItem: (item: ShopItem) => void;
  isPurchasing: boolean;
  isSaving: boolean;
}

function AvatarPageLayout({
  config, appearance, gold, ownedIds, shopItems,
  shopFilter, setShopFilter,
  editingName, setEditingName, nameInput, setNameInput, onSaveName,
  onUpdateAppearance, onBuyItem, onEquipItem,
  isPurchasing, isSaving,
}: LayoutProps) {
  const filteredShop = shopFilter === "all"
    ? shopItems
    : shopItems.filter(i => i.category === shopFilter);

  const ownedItems = shopItems.filter(i => ownedIds.includes(i.id));
  const filteredOwned = shopFilter === "all" || shopFilter === "all"
    ? ownedItems
    : ownedItems.filter(i => i.category === shopFilter);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 md:px-6 py-8 max-w-5xl">
        {/* Back nav */}
        <div className="flex items-center gap-3 mb-6">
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
          {/* Left: Avatar display */}
          <div className="space-y-4">
            <Card className="p-6 flex flex-col items-center gap-4">
              <AvatarDisplay appearance={appearance} size="xl" />

              {/* Avatar name */}
              {editingName ? (
                <div className="flex gap-2 w-full">
                  <Input value={nameInput} onChange={e => setNameInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && onSaveName()}
                    className="text-center font-bold" maxLength={20} autoFocus
                    data-testid="input-avatar-name" />
                  <Button size="icon" onClick={onSaveName} data-testid="button-save-name">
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

              {/* Gold balance */}
              <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-yellow-500/10 border border-yellow-500/30">
                <Coins className="w-4 h-4 text-yellow-400" />
                <span className="font-mono font-bold text-yellow-400">{gold}</span>
                <span className="text-xs text-muted-foreground">gold</span>
              </div>

              <p className="text-xs text-muted-foreground text-center">
                Earn gold by completing quests, logging moods, and finishing time blocks
              </p>
            </Card>

            {/* Equipped summary */}
            <Card className="p-4">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Currently Equipped</h3>
              <div className="space-y-2">
                {(["shirt","pants","face","emote","helmet","armor","weapon","cape","accessory"]).map(cat => {
                  const slotKey = CATEGORY_SLOT[cat] as keyof AvatarConfig;
                  const equippedId = config[slotKey] as string | null;
                  const item = shopItems.find(i => i.id === equippedId);
                  if (!item && ["helmet","armor","weapon","cape","accessory"].includes(cat)) return null;
                  return (
                    <div key={cat} className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground capitalize">{cat}</span>
                      {item ? (
                        <span className="font-medium" style={{ color: item.color }}>{item.name}</span>
                      ) : (
                        <span className="text-muted-foreground/50 text-xs">default</span>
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
                <TabsTrigger value="look"      className="flex-1 gap-2" data-testid="tab-look">
                  <Palette className="w-4 h-4" /> Look
                </TabsTrigger>
                <TabsTrigger value="wardrobe"  className="flex-1 gap-2" data-testid="tab-wardrobe">
                  <Package className="w-4 h-4" /> Wardrobe
                  {ownedIds.length > 0 && <Badge className="ml-1 text-xs px-1.5 py-0">{ownedIds.length}</Badge>}
                </TabsTrigger>
                <TabsTrigger value="shop"      className="flex-1 gap-2" data-testid="tab-shop">
                  <ShoppingBag className="w-4 h-4" /> Shop
                </TabsTrigger>
              </TabsList>

              {/* ── Look Tab ── */}
              <TabsContent value="look" className="space-y-6">
                {(() => {
                  const ownedShirts     = shopItems.filter(i => i.category === "shirt"  && ownedIds.includes(i.id));
                  const ownedPants      = shopItems.filter(i => i.category === "pants"  && ownedIds.includes(i.id));
                  const ownedFaceItems  = shopItems.filter(i => i.category === "face"   && ownedIds.includes(i.id));
                  const ownedEmotes     = shopItems.filter(i => i.category === "emote"  && ownedIds.includes(i.id));
                  return (
                    <>
                {/* Skin Tone */}
                <div>
                  <h3 className="text-sm font-semibold mb-3">Skin Tone</h3>
                  <div className="flex gap-3 flex-wrap">
                    {SKIN_TONES.map(s => (
                      <button key={s.id} onClick={() => onUpdateAppearance({ skinTone: s.id })}
                        className={`w-10 h-10 rounded-full border-2 transition-transform hover:scale-110
                          ${config.skinTone === s.id ? 'border-primary scale-110 ring-2 ring-primary/30' : 'border-border'}`}
                        style={{ backgroundColor: s.hex }} title={s.label}
                        data-testid={`button-skin-${s.id}`} />
                    ))}
                  </div>
                </div>

                {/* Hair Style */}
                <div>
                  <h3 className="text-sm font-semibold mb-3">Hair Style</h3>
                  <div className="grid grid-cols-3 gap-2">
                    {HAIR_STYLES.map(h => (
                      <button key={h.id} onClick={() => onUpdateAppearance({ hairStyle: h.id })}
                        className={`py-2 px-3 rounded-md border text-sm font-medium transition-colors
                          ${config.hairStyle === h.id ? 'border-primary bg-primary/15 text-primary' : 'border-border hover-elevate'}`}
                        data-testid={`button-hairstyle-${h.id}`}>
                        {h.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Hair Color */}
                <div>
                  <h3 className="text-sm font-semibold mb-3">Hair Color</h3>
                  <div className="flex gap-3 flex-wrap">
                    {HAIR_COLORS.map(c => (
                      <button key={c.id} onClick={() => onUpdateAppearance({ hairColor: c.id })}
                        className={`w-9 h-9 rounded-full border-2 transition-transform hover:scale-110
                          ${config.hairColor === c.id ? 'border-primary scale-110 ring-2 ring-primary/30' : 'border-border'}`}
                        style={{ backgroundColor: c.hex }}
                        data-testid={`button-haircolor-${c.id}`} />
                    ))}
                  </div>
                </div>

                {/* Eye Color */}
                <div>
                  <h3 className="text-sm font-semibold mb-3">Eye Color</h3>
                  <div className="flex gap-3 flex-wrap">
                    {EYE_COLORS.map(c => (
                      <button key={c.id} onClick={() => onUpdateAppearance({ eyeColor: c.id })}
                        className={`w-9 h-9 rounded-full border-2 transition-transform hover:scale-110
                          ${config.eyeColor === c.id ? 'border-primary scale-110 ring-2 ring-primary/30' : 'border-border'}`}
                        style={{ backgroundColor: c.hex }}
                        data-testid={`button-eyecolor-${c.id}`} />
                    ))}
                  </div>
                </div>

                {/* Shirt Color */}
                <div>
                  <h3 className="text-sm font-semibold mb-3">Shirt Color</h3>
                  {ownedShirts.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No shirts owned yet — visit the Shop!</p>
                  ) : (
                    <div className="flex gap-3 flex-wrap">
                      <button onClick={() => onUpdateAppearance({ equippedShirt: null })}
                        className={`w-10 h-10 rounded-full border-2 transition-transform hover:scale-110
                          ${!config.equippedShirt ? 'border-primary scale-110 ring-2 ring-primary/30' : 'border-border'}`}
                        style={{ background: "linear-gradient(135deg,#3D4F6A 50%,#2a3a55 50%)" }}
                        title="Default" data-testid="button-shirt-default" />
                      {ownedShirts.map(item => (
                        <button key={item.id} onClick={() => onUpdateAppearance({ equippedShirt: item.id })}
                          className={`w-10 h-10 rounded-full border-2 transition-transform hover:scale-110
                            ${config.equippedShirt === item.id ? 'border-primary scale-110 ring-2 ring-primary/30' : 'border-border'}`}
                          style={{ backgroundColor: item.color }} title={item.name}
                          data-testid={`button-shirt-${item.id}`} />
                      ))}
                    </div>
                  )}
                </div>

                {/* Pants Color */}
                <div>
                  <h3 className="text-sm font-semibold mb-3">Pants Color</h3>
                  {ownedPants.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No pants owned yet — visit the Shop!</p>
                  ) : (
                    <div className="flex gap-3 flex-wrap">
                      <button onClick={() => onUpdateAppearance({ equippedPants: null })}
                        className={`w-10 h-10 rounded-full border-2 transition-transform hover:scale-110
                          ${!config.equippedPants ? 'border-primary scale-110 ring-2 ring-primary/30' : 'border-border'}`}
                        style={{ background: "linear-gradient(135deg,#1E293B 50%,#111827 50%)" }}
                        title="Default" data-testid="button-pants-default" />
                      {ownedPants.map(item => (
                        <button key={item.id} onClick={() => onUpdateAppearance({ equippedPants: item.id })}
                          className={`w-10 h-10 rounded-full border-2 transition-transform hover:scale-110
                            ${config.equippedPants === item.id ? 'border-primary scale-110 ring-2 ring-primary/30' : 'border-border'}`}
                          style={{ backgroundColor: item.color }} title={item.name}
                          data-testid={`button-pants-${item.id}`} />
                      ))}
                    </div>
                  )}
                </div>

                {/* Face Accessory */}
                <div>
                  <h3 className="text-sm font-semibold mb-3">Face Accessory</h3>
                  {ownedFaceItems.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No face accessories yet — check the Shop!</p>
                  ) : (
                    <div className="flex gap-2 flex-wrap">
                      <button onClick={() => onUpdateAppearance({ equippedFace: null })}
                        className={`px-3 py-1.5 rounded-md border text-sm font-medium
                          ${!config.equippedFace ? 'border-primary bg-primary/15 text-primary' : 'border-border hover-elevate'}`}
                        data-testid="button-face-none">None</button>
                      {ownedFaceItems.map(item => (
                        <button key={item.id} onClick={() => onUpdateAppearance({ equippedFace: item.id })}
                          className={`flex items-center gap-2 px-3 py-1.5 rounded-md border text-sm font-medium transition-colors
                            ${config.equippedFace === item.id ? 'border-primary bg-primary/15 text-primary' : 'border-border hover-elevate'}`}
                          data-testid={`button-face-${item.id}`}>
                          <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                          {item.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Active Emote */}
                <div>
                  <h3 className="text-sm font-semibold mb-3">Active Emote</h3>
                  {ownedEmotes.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No emotes owned yet — buy some in the Shop!</p>
                  ) : (
                    <div className="flex gap-2 flex-wrap">
                      <button onClick={() => onUpdateAppearance({ equippedEmote: null })}
                        className={`px-3 py-1.5 rounded-md border text-sm font-medium
                          ${!config.equippedEmote ? 'border-primary bg-primary/15 text-primary' : 'border-border hover-elevate'}`}
                        data-testid="button-emote-none">None</button>
                      {ownedEmotes.map(item => (
                        <button key={item.id} onClick={() => onUpdateAppearance({ equippedEmote: item.id })}
                          className={`px-3 py-1.5 rounded-md border text-sm font-medium transition-colors
                            ${config.equippedEmote === item.id ? 'border-primary bg-primary/15 text-primary' : 'border-border hover-elevate'}`}
                          data-testid={`button-emote-${item.id}`}>
                          {item.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                    </>
                  );
                })()}
              </TabsContent>

              {/* ── Wardrobe Tab ── */}
              <TabsContent value="wardrobe" className="space-y-4">
                {/* Category filter */}
                <div className="flex gap-2 flex-wrap">
                  {CATEGORIES.map(cat => (
                    <Button key={cat} size="sm" variant={shopFilter === cat ? "default" : "outline"}
                      onClick={() => setShopFilter(cat)} className="capitalize"
                      data-testid={`filter-${cat}`}>
                      {cat}
                    </Button>
                  ))}
                </div>

                {filteredOwned.length === 0 ? (
                  <div className="text-center py-10 text-muted-foreground">
                    <Package className="w-10 h-10 mx-auto mb-3 opacity-30" />
                    <p className="text-sm">No items yet. Visit the Shop to buy gear!</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {filteredOwned.map(item => {
                      const rStyle = RARITY_STYLE[item.rarity] ?? RARITY_STYLE.common;
                      const slotKey = CATEGORY_SLOT[item.category];
                      const isEquipped = config[slotKey] === item.id;
                      return (
                        <Card key={item.id} className={`p-3 flex flex-col gap-2 ${isEquipped ? 'border-primary/50 bg-primary/5' : ''}`}
                          data-testid={`wardrobe-item-${item.id}`}>
                          <div className="w-12 h-12 rounded-lg flex items-center justify-center mx-auto"
                            style={{ backgroundColor: `${item.color}22`, border: `2px solid ${item.color}55` }}>
                            <div className="w-6 h-6 rounded-sm" style={{ backgroundColor: item.color }} />
                          </div>
                          <div className="text-center">
                            <p className="text-xs font-semibold leading-tight">{item.name}</p>
                            <Badge className={`text-xs mt-1 ${rStyle.className}`} variant="outline">
                              {rStyle.label}
                            </Badge>
                          </div>
                          <Button size="sm" variant={isEquipped ? "default" : "outline"} className="w-full text-xs"
                            onClick={() => onEquipItem(item)}
                            data-testid={`button-equip-${item.id}`}>
                            {isEquipped ? "Unequip" : "Equip"}
                          </Button>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </TabsContent>

              {/* ── Shop Tab ── */}
              <TabsContent value="shop" className="space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div className="flex gap-2 flex-wrap">
                    {CATEGORIES.map(cat => (
                      <Button key={cat} size="sm" variant={shopFilter === cat ? "default" : "outline"}
                        onClick={() => setShopFilter(cat)} className="capitalize"
                        data-testid={`shop-filter-${cat}`}>
                        {cat}
                      </Button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5 text-sm">
                    <Coins className="w-4 h-4 text-yellow-400" />
                    <span className="font-mono font-bold text-yellow-400">{gold}</span>
                    <span className="text-muted-foreground">gold</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {filteredShop.map(item => {
                    const rStyle = RARITY_STYLE[item.rarity] ?? RARITY_STYLE.common;
                    const isOwned = ownedIds.includes(item.id);
                    const slotKey = CATEGORY_SLOT[item.category];
                    const isEquipped = config[slotKey] === item.id;
                    const canAfford = gold >= item.goldCost;
                    return (
                      <Card key={item.id} className={`p-3 flex flex-col gap-2 ${isOwned ? 'opacity-80' : ''}`}
                        data-testid={`shop-item-${item.id}`}>
                        {/* Icon swatch */}
                        <div className="w-14 h-14 rounded-xl flex items-center justify-center mx-auto"
                          style={{ backgroundColor: `${item.color}22`, border: `2px solid ${item.color}60` }}>
                          <div className="w-7 h-7 rounded-md" style={{ backgroundColor: item.color }} />
                        </div>
                        {/* Info */}
                        <div className="text-center space-y-1">
                          <p className="text-xs font-semibold leading-tight">{item.name}</p>
                          <p className="text-xs text-muted-foreground leading-tight line-clamp-2">{item.description}</p>
                          <Badge className={`text-xs ${rStyle.className}`} variant="outline">
                            {rStyle.label}
                          </Badge>
                        </div>
                        {/* Price + action */}
                        <div className="flex items-center gap-1 justify-center text-sm">
                          <Coins className="w-3.5 h-3.5 text-yellow-400" />
                          <span className={`font-mono font-bold ${canAfford || isOwned ? 'text-yellow-400' : 'text-destructive'}`}>
                            {item.goldCost}
                          </span>
                        </div>
                        {isOwned ? (
                          <Button size="sm" variant={isEquipped ? "default" : "outline"} className="w-full text-xs"
                            onClick={() => onEquipItem(item)}
                            data-testid={`button-equip-shop-${item.id}`}>
                            {isEquipped ? "Equipped" : "Equip"}
                          </Button>
                        ) : (
                          <Button size="sm" className="w-full text-xs"
                            disabled={!canAfford || isPurchasing}
                            onClick={() => onBuyItem(item)}
                            data-testid={`button-buy-${item.id}`}>
                            {canAfford ? "Buy" : "Need more gold"}
                          </Button>
                        )}
                      </Card>
                    );
                  })}
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </main>
    </div>
  );
}

// ── Export ────────────────────────────────────────────────────────────
export default function AvatarPage() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <AuthAvatarPage /> : <GuestAvatarPage />;
}
