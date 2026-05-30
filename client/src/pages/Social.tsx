import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import {
  Users, MessageSquare, Trophy, Search, UserPlus, Check, X,
  Send, ChevronLeft, Plus, LogIn, Gamepad2, Dumbbell, BookOpen,
  Coffee, Music, Palette, Globe, Hand, Activity, PartyPopper,
  Sparkles, Smile, History, Loader2, ChevronDown
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/Header";
import AvatarDisplay from "@/components/AvatarDisplay";
import { resolveAppearance, COSMETICS, isItemUnlocked, type AvatarAppearance } from "@shared/avatarCatalog";

function resolveAvatarSocial(config: any): AvatarAppearance {
  return resolveAppearance(config);
}

const LEVEL_TITLES = [
  { min: 1,  max: 2,   title: "Beginner Grinder"   },
  { min: 3,  max: 5,   title: "Rising Player"       },
  { min: 6,  max: 10,  title: "Focused Player"      },
  { min: 11, max: 20,  title: "Disciplined Builder" },
  { min: 21, max: 30,  title: "Veteran Achiever"    },
  { min: 31, max: 50,  title: "Elite Performer"     },
  { min: 51, max: 999, title: "IRL Champion"        },
];

const getLevelTitle = (lvl: number) =>
  LEVEL_TITLES.find(t => lvl >= t.min && lvl <= t.max)?.title || "IRL Champion";

const GROUP_ICONS = [
  { value: "Gamepad2", label: "Gaming",   icon: Gamepad2  },
  { value: "Dumbbell", label: "Fitness",  icon: Dumbbell  },
  { value: "BookOpen", label: "Study",    icon: BookOpen  },
  { value: "Coffee",   label: "Lifestyle",icon: Coffee    },
  { value: "Music",    label: "Music",    icon: Music     },
  { value: "Palette",  label: "Creative", icon: Palette   },
  { value: "Globe",    label: "General",  icon: Globe     },
];

const getGroupIcon = (name: string) => GROUP_ICONS.find(g => g.value === name)?.icon || Users;

// Visual metadata for emote reactions, keyed by the cosmetic's `style`.
const EMOTE_ICONS: Record<string, typeof Hand> = {
  wave: Hand,
  flex: Dumbbell,
  dance: Music,
  pushup: Activity,
  celebrate: PartyPopper,
  meditate: Sparkles,
  highfive: Hand,
  victory: Trophy,
};
const EMOTE_META = (style: string) => {
  const item = COSMETICS.find(c => c.category === 'emote' && c.style === style);
  return {
    name: item?.name || style,
    color: item?.color || '#3498DB',
    Icon: EMOTE_ICONS[style] || Smile,
  };
};

function initials(firstName?: string | null, lastName?: string | null) {
  return [(firstName || '')[0], (lastName || '')[0]].filter(Boolean).join('').toUpperCase() || '?';
}

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

// ── Chat Panel ──────────────────────────────────────────────────────────
interface ChatMessage { id: string; senderId: string; senderName: string; content: string; createdAt: string; }
interface ChatPanelProps {
  title: string;
  subtitle?: string;
  queryKey: string[];
  fetchUrl: string;
  sendUrl: string;
  currentUserId: string;
  onBack?: () => void;
}

function ChatPanel({ title, subtitle, queryKey, fetchUrl, sendUrl, currentUserId, onBack }: ChatPanelProps) {
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const { data: msgs = [] } = useQuery<ChatMessage[]>({
    queryKey,
    refetchInterval: 3000,
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [msgs]);

  const sendMutation = useMutation({
    mutationFn: async (content: string) => {
      const res = await apiRequest('POST', sendUrl, { content });
      return res.json();
    },
    onSuccess: () => {
      setInput('');
      queryClient.invalidateQueries({ queryKey });
    },
    onError: () => toast({ title: "Failed to send message", variant: "destructive" }),
  });

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    sendMutation.mutate(trimmed);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 p-4 border-b">
        {onBack && (
          <Button size="icon" variant="ghost" onClick={onBack} data-testid="button-chat-back">
            <ChevronLeft className="w-4 h-4" />
          </Button>
        )}
        <div>
          <p className="font-semibold text-sm">{title}</p>
          {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
        {msgs.length === 0 && (
          <p className="text-center text-sm text-muted-foreground py-8">
            No messages yet. Be the first to say something!
          </p>
        )}
        {msgs.map(msg => {
          const isMe = msg.senderId === currentUserId;
          return (
            <div key={msg.id} className={`flex gap-2 ${isMe ? 'flex-row-reverse' : ''}`}>
              {!isMe && (
                <Avatar className="w-7 h-7 flex-shrink-0">
                  <AvatarFallback className="text-xs">{msg.senderName[0]}</AvatarFallback>
                </Avatar>
              )}
              <div className={`max-w-[75%] ${isMe ? 'items-end' : 'items-start'} flex flex-col gap-0.5`}>
                {!isMe && <span className="text-xs text-muted-foreground px-1">{msg.senderName}</span>}
                <div className={`rounded-xl px-3 py-2 text-sm ${isMe ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}
                  data-testid={`message-${msg.id}`}>
                  {msg.content}
                </div>
                <span className="text-xs text-muted-foreground px-1">{timeAgo(msg.createdAt)}</span>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <div className="p-4 border-t flex gap-2">
        <Input
          placeholder="Type a message…"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
          data-testid="input-chat-message"
        />
        <Button size="icon" onClick={handleSend} disabled={sendMutation.isPending || !input.trim()} data-testid="button-send-message">
          <Send className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}

// ── Create Group Dialog ─────────────────────────────────────────────────
function CreateGroupDialog({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [interests, setInterests] = useState('');
  const [icon, setIcon] = useState('Globe');
  const { toast } = useToast();

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/social/groups', { name, description, interests, icon });
      return res.json();
    },
    onSuccess: () => {
      toast({ title: `Group "${name}" created!` });
      setOpen(false); setName(''); setDescription(''); setInterests(''); setIcon('Globe');
      onCreated();
    },
    onError: () => toast({ title: "Failed to create group", variant: "destructive" }),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2" data-testid="button-create-group">
          <Plus className="w-4 h-4" /> Create Group
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>Create a Group</DialogTitle></DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>Group Name</Label>
            <Input placeholder="e.g., Morning Grinders" value={name} onChange={e => setName(e.target.value)} data-testid="input-group-name" />
          </div>
          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea placeholder="What's this group about?" value={description} onChange={e => setDescription(e.target.value)} className="resize-none" rows={2} data-testid="input-group-description" />
          </div>
          <div className="space-y-2">
            <Label>Interests (comma-separated)</Label>
            <Input placeholder="gaming, fitness, study" value={interests} onChange={e => setInterests(e.target.value)} data-testid="input-group-interests" />
          </div>
          <div className="space-y-2">
            <Label>Icon</Label>
            <div className="grid grid-cols-7 gap-1">
              {GROUP_ICONS.map(g => {
                const Icon = g.icon;
                return (
                  <button key={g.value} type="button" onClick={() => setIcon(g.value)}
                    className={`p-2 rounded-md border flex items-center justify-center transition-colors
                      ${icon === g.value ? 'border-primary bg-primary/10' : 'border-border hover-elevate'}`}
                    data-testid={`button-group-icon-${g.value}`}>
                    <Icon className="w-4 h-4" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button onClick={() => createMutation.mutate()} disabled={!name.trim() || createMutation.isPending} data-testid="button-submit-group">
            Create Group
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Main Social Page ────────────────────────────────────────────────────
export default function Social() {
  const { isAuthenticated, user: authUser } = useAuth();
  const { toast } = useToast();
  const [friendSearch, setFriendSearch] = useState('');
  const [selectedDM, setSelectedDM] = useState<{ id: string; name: string } | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<{ id: string; name: string; memberCount: number } | null>(null);

  const myId: string = (authUser as any)?.id || (authUser as any)?.claims?.sub || '';
  const [myActiveEmote, setMyActiveEmote] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('friends');

  // A frozen snapshot of emotes received while away, captured before they are
  // marked as seen so the "while you were away" feed persists for this session.
  const [awayEmotes, setAwayEmotes] = useState<any[]>([]);
  const awayCaptured = useRef(false);
  const seenMarked = useRef(false);

  // Persistent history of reactions received over time (newest-first), loaded
  // lazily the first time the play space opens and paginated via a cursor.
  const HISTORY_PAGE_SIZE = 15;
  const [reactionHistory, setReactionHistory] = useState<any[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyHasMore, setHistoryHasMore] = useState(true);
  const historyLoaded = useRef(false);

  // Transient floating reactions shown over avatars in the play space.
  interface Reaction { key: string; targetId: string; emote: string; senderName: string; }
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const seenEmoteIds = useRef<Set<string>>(new Set());
  const emotesInitialized = useRef(false);

  // ── Queries ────────────────────────────────────────────────────────────
  const { data: friendAvatars = [] } = useQuery<any[]>({
    queryKey: ['/api/avatar/friends'],
    enabled: isAuthenticated,
  });
  const { data: myAvatarConfig } = useQuery<any>({
    queryKey: ['/api/avatar/config'],
    enabled: isAuthenticated,
  });
  const { data: myItems = [] } = useQuery<{ itemId: string }[]>({
    queryKey: ['/api/avatar/items'],
    enabled: isAuthenticated,
  });

  const { data: recentEmotes = [] } = useQuery<any[]>({
    queryKey: ['/api/avatar/emotes'],
    enabled: isAuthenticated,
    refetchInterval: 3000,
  });

  // Emotes received since the last visit — used to notify the player of
  // reactions that arrived while they were away from the play space.
  const { data: missedEmotes = [] } = useQuery<any[]>({
    queryKey: ['/api/avatar/emotes/missed'],
    enabled: isAuthenticated,
  });

  const { data: friendships = [], refetch: refetchFriends } = useQuery<any[]>({
    queryKey: ['/api/social/friends'],
    enabled: isAuthenticated,
  });

  const { data: searchResults = [] } = useQuery<any[]>({
    queryKey: ['/api/social/users/search', friendSearch],
    enabled: isAuthenticated && friendSearch.length >= 2,
  });

  const { data: publicGroups = [], refetch: refetchGroups } = useQuery<any[]>({
    queryKey: ['/api/social/groups'],
    enabled: isAuthenticated,
  });

  const { data: myGroups = [] } = useQuery<any[]>({
    queryKey: ['/api/social/groups/mine'],
    enabled: isAuthenticated,
  });

  const { data: leaderboard = [] } = useQuery<any[]>({
    queryKey: ['/api/social/leaderboard'],
    enabled: isAuthenticated,
  });

  // ── Mutations ──────────────────────────────────────────────────────────
  const addFriendMutation = useMutation({
    mutationFn: async (userId: string) => {
      const res = await apiRequest('POST', `/api/social/friends/${userId}`);
      return res.json();
    },
    onSuccess: () => { toast({ title: "Friend request sent!" }); refetchFriends(); },
    onError: () => toast({ title: "Could not send request", variant: "destructive" }),
  });

  const respondMutation = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: 'accept' | 'decline' }) => {
      const res = await apiRequest('PATCH', `/api/social/friends/${id}/${action}`);
      return res.json();
    },
    onSuccess: (_data, vars) => {
      toast({ title: vars.action === 'accept' ? "Friend added!" : "Request declined" });
      refetchFriends();
    },
  });

  const joinGroupMutation = useMutation({
    mutationFn: async (groupId: string) => {
      const res = await apiRequest('POST', `/api/social/groups/${groupId}/join`);
      return res.json();
    },
    onSuccess: () => { toast({ title: "Joined group!" }); refetchGroups(); queryClient.invalidateQueries({ queryKey: ['/api/social/groups/mine'] }); },
    onError: () => toast({ title: "Could not join group", variant: "destructive" }),
  });

  const sendEmoteMutation = useMutation({
    mutationFn: async ({ recipientId, emote }: { recipientId: string; emote: string }) => {
      const res = await apiRequest('POST', '/api/avatar/emote', { recipientId, emote });
      return res.json();
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['/api/avatar/emotes'] }); },
    onError: (e: any) => {
      // apiRequest throws `"<status>: <body>"`; surface a clean message, falling
      // back to a friendly default if the body isn't the expected JSON.
      let title = "Could not send emote";
      const raw = (e?.message ?? "").replace(/^\d+:\s*/, "");
      try { title = JSON.parse(raw).message || title; }
      catch { if (raw) title = raw; }
      toast({ title, variant: "destructive" });
    },
  });

  const markEmotesSeenMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/avatar/emotes/seen');
      return res.json();
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['/api/avatar/emotes/missed'] }); },
  });

  // Load a page of reaction history, appending older rows. `reset` reloads from
  // the top (used on the first open of the play space).
  const loadReactionHistory = async (reset = false) => {
    if (historyLoading) return;
    setHistoryLoading(true);
    try {
      const params = new URLSearchParams({ limit: String(HISTORY_PAGE_SIZE) });
      if (!reset && reactionHistory.length > 0) {
        params.set('before', reactionHistory[reactionHistory.length - 1].createdAt);
      }
      const res = await apiRequest('GET', `/api/avatar/emotes/history?${params.toString()}`);
      const page: any[] = await res.json();
      setReactionHistory(prev => (reset ? page : [...prev, ...page]));
      setHistoryHasMore(page.length === HISTORY_PAGE_SIZE);
    } catch {
      setHistoryHasMore(false);
    } finally {
      setHistoryLoading(false);
    }
  };

  // Lazily load the reaction history the first time the play space is opened.
  useEffect(() => {
    if (activeTab === 'playspace' && isAuthenticated && !historyLoaded.current) {
      historyLoaded.current = true;
      loadReactionHistory(true);
    }
  }, [activeTab, isAuthenticated]);

  // Capture a session snapshot of away-emotes once, then mark them seen the
  // first time the player opens the play space so the indicator clears.
  useEffect(() => {
    if (!awayCaptured.current && missedEmotes.length > 0) {
      setAwayEmotes(missedEmotes);
      awayCaptured.current = true;
    }
  }, [missedEmotes]);

  useEffect(() => {
    if (activeTab === 'playspace' && missedEmotes.length > 0 && !seenMarked.current) {
      seenMarked.current = true;
      markEmotesSeenMutation.mutate();
    }
  }, [activeTab, missedEmotes.length]);

  // Turn newly-arrived persisted emotes into transient floating reactions. The
  // first poll is used only to seed "seen" ids so we don't replay a backlog.
  useEffect(() => {
    if (!recentEmotes.length && !emotesInitialized.current) { emotesInitialized.current = true; return; }
    const fresh = recentEmotes.filter((e: any) => !seenEmoteIds.current.has(e.id));
    fresh.forEach((e: any) => seenEmoteIds.current.add(e.id));
    if (!emotesInitialized.current) { emotesInitialized.current = true; return; }
    if (fresh.length === 0) return;
    // Keep the loaded reaction-history list live: prepend newly-received emotes
    // (those targeted at me) so the player doesn't have to reload. Only do this
    // once history has been opened/loaded, since the initial load already
    // includes anything that arrived before then. Dedupe by emote id.
    if (historyLoaded.current) {
      const received = fresh.filter((e: any) => e.recipientId === myId);
      if (received.length > 0) {
        setReactionHistory(prev => {
          const existing = new Set(prev.map((p: any) => p.id));
          const toAdd = received.filter((e: any) => !existing.has(e.id));
          if (toAdd.length === 0) return prev;
          // `fresh` is oldest-first; reverse so the newest ends up at the top.
          return [...toAdd.reverse(), ...prev];
        });
      }
    }
    const newReactions: Reaction[] = fresh.map((e: any) => ({
      key: e.id, targetId: e.recipientId, emote: e.emote, senderName: e.senderName || 'A friend',
    }));
    setReactions(prev => [...prev, ...newReactions]);
    const timer = setTimeout(() => {
      setReactions(prev => prev.filter(r => !newReactions.some(nr => nr.key === r.key)));
    }, 3800);
    return () => clearTimeout(timer);
  }, [recentEmotes]);

  // ── Derived data ───────────────────────────────────────────────────────
  const accepted  = friendships.filter((f: any) => f.status === 'accepted');
  const pending   = friendships.filter((f: any) => f.status === 'pending' && f.receiverId === myId);
  const sent      = friendships.filter((f: any) => f.status === 'pending' && f.senderId === myId);
  const myGroupIds = new Set(myGroups.map((g: any) => g.id));
  const myOwnedItemIds = myItems.map((i) => i.itemId);
  const myLevel = (authUser as any)?.currentLevel || 1;
  const myOwnedEmotes = COSMETICS.filter(
    (i) => i.category === 'emote' && isItemUnlocked(i, myOwnedItemIds, myLevel),
  );
  const myAvatarAppearance: AvatarAppearance | null = myAvatarConfig ? resolveAvatarSocial(myAvatarConfig) : null;

  const isAlreadyFriend = (userId: string) =>
    friendships.some((f: any) =>
      (f.senderId === userId || f.receiverId === userId) && f.status !== 'declined'
    );

  // Floating reaction bubbles rendered over an avatar in the play space.
  const ReactionOverlay = ({ targetId }: { targetId: string }) => {
    const mine = reactions.filter(r => r.targetId === targetId);
    if (mine.length === 0) return null;
    return (
      <div className="pointer-events-none absolute inset-x-0 -top-1 flex flex-col items-center" data-testid={`reactions-${targetId}`}>
        {mine.map((r, idx) => {
          const meta = EMOTE_META(r.emote);
          const Icon = meta.Icon;
          return (
            <div
              key={r.key}
              className="emote-reaction absolute flex items-center gap-1 rounded-full bg-background/90 backdrop-blur-sm border border-border px-2 py-1 shadow-md whitespace-nowrap"
              style={{ left: `${50 + (idx % 2 === 0 ? -1 : 1) * (8 + idx * 4)}%`, transform: 'translateX(-50%)' }}
              data-testid={`reaction-${r.key}`}
            >
              <Icon className="w-3.5 h-3.5" style={{ color: meta.color }} />
              <span className="text-[11px] font-semibold leading-none">{meta.name}</span>
              <span className="text-[10px] text-muted-foreground leading-none">· {r.senderName}</span>
            </div>
          );
        })}
      </div>
    );
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 py-16 text-center max-w-md">
          <div className="w-16 h-16 rounded-2xl bg-primary/15 flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8 text-primary" />
          </div>
          <h2 className="text-2xl font-bold font-display mb-2">Community Hub</h2>
          <p className="text-muted-foreground mb-6">
            Login to connect with other players, join groups, and build friendships around shared goals.
          </p>
          <Button onClick={() => window.location.href = '/api/login'} className="gap-2" data-testid="button-social-login">
            <LogIn className="w-4 h-4" /> Login to Connect
          </Button>
        </main>
      </div>
    );
  }

  if (selectedDM) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Header />
        <div className="flex-1 flex flex-col container mx-auto px-4 py-4 max-w-2xl" style={{ height: 'calc(100vh - 64px)' }}>
          <ChatPanel
            title={selectedDM.name}
            subtitle="Direct Message"
            queryKey={['/api/social/messages/dm', selectedDM.id]}
            fetchUrl={`/api/social/messages/dm/${selectedDM.id}`}
            sendUrl={`/api/social/messages/dm/${selectedDM.id}`}
            currentUserId={myId}
            onBack={() => setSelectedDM(null)}
          />
        </div>
      </div>
    );
  }

  if (selectedGroup) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Header />
        <div className="flex-1 flex flex-col container mx-auto px-4 py-4 max-w-2xl" style={{ height: 'calc(100vh - 64px)' }}>
          <ChatPanel
            title={selectedGroup.name}
            subtitle={`${selectedGroup.memberCount} members`}
            queryKey={['/api/social/messages/group', selectedGroup.id]}
            fetchUrl={`/api/social/messages/group/${selectedGroup.id}`}
            sendUrl={`/api/social/messages/group/${selectedGroup.id}`}
            currentUserId={myId}
            onBack={() => setSelectedGroup(null)}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 md:px-6 lg:px-8 py-8 max-w-3xl">

        <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <Link href="/">
              <Button size="icon" variant="ghost" data-testid="button-back-home">
                <ChevronLeft className="w-5 h-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-2xl font-bold font-display">Community Hub</h1>
              <p className="text-sm text-muted-foreground">Connect, grow, and level up together</p>
            </div>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="w-full mb-6" data-testid="tabs-social">
            <TabsTrigger value="friends" className="flex-1 gap-1.5 text-xs sm:text-sm" data-testid="tab-friends">
              <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Friends
              {pending.length > 0 && <Badge className="ml-1 text-xs px-1.5 py-0">{pending.length}</Badge>}
            </TabsTrigger>
            <TabsTrigger value="groups" className="flex-1 gap-1.5 text-xs sm:text-sm" data-testid="tab-groups">
              <MessageSquare className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Groups
            </TabsTrigger>
            <TabsTrigger value="leaderboard" className="flex-1 gap-1.5 text-xs sm:text-sm" data-testid="tab-leaderboard">
              <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Board
            </TabsTrigger>
            <TabsTrigger value="playspace" className="flex-1 gap-1.5 text-xs sm:text-sm" data-testid="tab-playspace">
              <Gamepad2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Play Space
              {missedEmotes.length > 0 && (
                <Badge className="ml-1 text-xs px-1.5 py-0" data-testid="badge-missed-emotes">{missedEmotes.length}</Badge>
              )}
            </TabsTrigger>
          </TabsList>

          {/* ── Friends Tab ── */}
          <TabsContent value="friends" className="space-y-4">
            {/* Search */}
            <Card className="p-4">
              <div className="space-y-3">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="Search by name or email…"
                      value={friendSearch}
                      onChange={e => setFriendSearch(e.target.value)}
                      className="pl-9"
                      data-testid="input-friend-search"
                    />
                  </div>
                </div>
                {friendSearch.length >= 2 && (
                  <div className="space-y-2">
                    {searchResults.length === 0 && <p className="text-sm text-muted-foreground text-center py-2">No users found</p>}
                    {searchResults.map((u: any) => (
                      <div key={u.id} className="flex items-center gap-3 p-2 rounded-md bg-muted/30" data-testid={`search-result-${u.id}`}>
                        <Avatar className="w-8 h-8">
                          <AvatarImage src={u.profileImageUrl} />
                          <AvatarFallback className="text-xs">{initials(u.firstName, u.lastName)}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium">{u.firstName} {u.lastName}</p>
                          <p className="text-xs text-muted-foreground">Level {u.currentLevel} · {getLevelTitle(u.currentLevel)}</p>
                        </div>
                        <Button
                          size="icon"
                          variant="outline"
                          onClick={() => addFriendMutation.mutate(u.id)}
                          disabled={isAlreadyFriend(u.id) || addFriendMutation.isPending}
                          data-testid={`button-add-friend-${u.id}`}
                        >
                          <UserPlus className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Card>

            {/* Pending requests */}
            {pending.length > 0 && (
              <Card className="p-4">
                <h3 className="text-sm font-semibold mb-3">Pending Requests</h3>
                <div className="space-y-2">
                  {pending.map((f: any) => (
                    <div key={f.id} className="flex items-center gap-3 p-2 rounded-md bg-muted/30" data-testid={`pending-request-${f.id}`}>
                      <Avatar className="w-8 h-8">
                        <AvatarImage src={f.otherUser?.profileImageUrl} />
                        <AvatarFallback className="text-xs">{initials(f.otherUser?.firstName, f.otherUser?.lastName)}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{f.otherUser?.firstName} {f.otherUser?.lastName}</p>
                        <p className="text-xs text-muted-foreground">wants to connect</p>
                      </div>
                      <div className="flex gap-1">
                        <Button size="icon" variant="outline" onClick={() => respondMutation.mutate({ id: f.id, action: 'accept' })} data-testid={`button-accept-${f.id}`}>
                          <Check className="w-4 h-4 text-chart-3" />
                        </Button>
                        <Button size="icon" variant="outline" onClick={() => respondMutation.mutate({ id: f.id, action: 'decline' })} data-testid={`button-decline-${f.id}`}>
                          <X className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* Sent requests */}
            {sent.length > 0 && (
              <div className="text-xs text-muted-foreground px-1">
                {sent.length} pending request{sent.length > 1 ? 's' : ''} sent
              </div>
            )}

            {/* Friends list */}
            {accepted.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground">
                <Users className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="text-sm">No friends yet. Search for players to connect!</p>
              </div>
            ) : (
              <div className="space-y-2">
                {accepted.map((f: any) => (
                  <Card
                    key={f.id}
                    className="p-3 hover-elevate cursor-pointer"
                    onClick={() => setSelectedDM({ id: f.otherUser?.id, name: `${f.otherUser?.firstName || ''} ${f.otherUser?.lastName || ''}`.trim() })}
                    data-testid={`friend-card-${f.id}`}
                  >
                    <div className="flex items-center gap-3">
                      <Avatar className="w-10 h-10">
                        <AvatarImage src={f.otherUser?.profileImageUrl} />
                        <AvatarFallback>{initials(f.otherUser?.firstName, f.otherUser?.lastName)}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm">{f.otherUser?.firstName} {f.otherUser?.lastName}</p>
                        <p className="text-xs text-muted-foreground">
                          Level {f.otherUser?.currentLevel} · {getLevelTitle(f.otherUser?.currentLevel || 1)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-mono font-semibold text-chart-3">
                          {(f.otherUser?.totalXP || 0).toLocaleString()} XP
                        </p>
                        <MessageSquare className="w-4 h-4 text-muted-foreground ml-auto mt-1" />
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* ── Groups Tab ── */}
          <TabsContent value="groups" className="space-y-4">
            <div className="flex justify-between items-center">
              <p className="text-sm text-muted-foreground">Discover groups or start your own</p>
              <CreateGroupDialog onCreated={() => { refetchGroups(); queryClient.invalidateQueries({ queryKey: ['/api/social/groups/mine'] }); }} />
            </div>

            {myGroups.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Your Groups</h3>
                <div className="space-y-2">
                  {myGroups.map((g: any) => {
                    const GIcon = getGroupIcon(g.icon);
                    return (
                      <Card
                        key={g.id}
                        className="p-3 hover-elevate cursor-pointer"
                        onClick={() => setSelectedGroup({ id: g.id, name: g.name, memberCount: g.memberCount })}
                        data-testid={`my-group-card-${g.id}`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-primary/15 flex items-center justify-center shrink-0">
                            <GIcon className="w-5 h-5 text-primary" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm">{g.name}</p>
                            <p className="text-xs text-muted-foreground">{g.memberCount} member{g.memberCount !== 1 ? 's' : ''}</p>
                          </div>
                          <MessageSquare className="w-4 h-4 text-muted-foreground" />
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">All Groups</h3>
              {publicGroups.length === 0 && (
                <div className="text-center py-10 text-muted-foreground">
                  <MessageSquare className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p className="text-sm">No groups yet. Create the first one!</p>
                </div>
              )}
              <div className="space-y-2">
                {publicGroups.map((g: any) => {
                  const GIcon = getGroupIcon(g.icon);
                  const isMember = myGroupIds.has(g.id);
                  return (
                    <Card key={g.id} className="p-3" data-testid={`group-card-${g.id}`}>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-chart-2/15 flex items-center justify-center shrink-0">
                          <GIcon className="w-5 h-5 text-chart-2" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm">{g.name}</p>
                          <p className="text-xs text-muted-foreground">{g.memberCount} member{g.memberCount !== 1 ? 's' : ''}{g.description ? ` · ${g.description}` : ''}</p>
                          {g.interests && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {g.interests.split(',').map((tag: string) => tag.trim()).filter(Boolean).map((tag: string) => (
                                <Badge key={tag} variant="secondary" className="text-xs px-1.5 py-0">{tag}</Badge>
                              ))}
                            </div>
                          )}
                        </div>
                        {isMember ? (
                          <Button
                            size="icon"
                            variant="outline"
                            onClick={() => setSelectedGroup({ id: g.id, name: g.name, memberCount: g.memberCount })}
                            data-testid={`button-open-group-${g.id}`}
                          >
                            <MessageSquare className="w-4 h-4" />
                          </Button>
                        ) : (
                          <Button
                            size="icon"
                            variant="outline"
                            onClick={() => joinGroupMutation.mutate(g.id)}
                            disabled={joinGroupMutation.isPending}
                            data-testid={`button-join-group-${g.id}`}
                          >
                            <Plus className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          </TabsContent>

          {/* ── Leaderboard Tab ── */}
          <TabsContent value="leaderboard" className="space-y-3">
            <p className="text-sm text-muted-foreground">You + your friends, ranked by total XP</p>
            {leaderboard.length === 0 && (
              <div className="text-center py-10 text-muted-foreground">
                <Trophy className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="text-sm">Add friends to see the leaderboard!</p>
              </div>
            )}
            <div className="space-y-2">
              {leaderboard.map((u: any, i: number) => {
                const isMe = u.id === myId;
                const medals = ['text-chart-4', 'text-muted-foreground', 'text-chart-4'];
                return (
                  <Card
                    key={u.id}
                    className={`p-3 ${isMe ? 'border-primary/40 bg-primary/5' : ''}`}
                    data-testid={`leaderboard-row-${u.id}`}
                  >
                    <div className="flex items-center gap-3">
                      <span className={`text-lg font-bold font-display w-7 text-center ${i < 3 ? medals[i] : 'text-muted-foreground'}`}>
                        {i + 1}
                      </span>
                      <Avatar className="w-9 h-9">
                        <AvatarImage src={u.profileImageUrl} />
                        <AvatarFallback className="text-xs">{initials(u.firstName, u.lastName)}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">
                          {u.firstName} {u.lastName}
                          {isMe && <span className="text-xs text-primary ml-2">(you)</span>}
                        </p>
                        <p className="text-xs text-muted-foreground">Level {u.currentLevel} · {getLevelTitle(u.currentLevel)}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono font-bold text-sm text-chart-3">{(u.totalXP || 0).toLocaleString()}</p>
                        <p className="text-xs text-muted-foreground">XP</p>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </TabsContent>

          {/* ── Play Space Tab ── */}
          <TabsContent value="playspace" className="space-y-4">
            <p className="text-sm text-muted-foreground">Your crew's hangout — tap a friend's avatar to send them an emote, and watch reactions pop up live.</p>

            {awayEmotes.length > 0 && (
              <Card className="p-4" data-testid="card-away-emotes">
                <div className="flex items-center gap-2 mb-3">
                  <Smile className="w-4 h-4 text-primary" />
                  <h3 className="text-sm font-semibold">
                    While you were away · {awayEmotes.length} reaction{awayEmotes.length !== 1 ? 's' : ''}
                  </h3>
                </div>
                <div className="space-y-1.5">
                  {awayEmotes.map((e: any) => {
                    const meta = EMOTE_META(e.emote);
                    const Icon = meta.Icon;
                    return (
                      <div key={e.id} className="flex items-center gap-2.5 text-sm" data-testid={`away-emote-${e.id}`}>
                        <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: `${meta.color}22` }}>
                          <Icon className="w-3.5 h-3.5" style={{ color: meta.color }} />
                        </div>
                        <span className="flex-1 min-w-0">
                          <span className="font-medium">{e.senderName}</span>
                          <span className="text-muted-foreground"> sent you a {meta.name}</span>
                        </span>
                        {e.createdAt && <span className="text-xs text-muted-foreground shrink-0">{timeAgo(e.createdAt)}</span>}
                      </div>
                    );
                  })}
                </div>
              </Card>
            )}

            <Card className="p-4" data-testid="card-reaction-history">
              <div className="flex items-center gap-2 mb-3">
                <History className="w-4 h-4 text-primary" />
                <h3 className="text-sm font-semibold">Reactions history</h3>
              </div>
              {historyLoading && reactionHistory.length === 0 ? (
                <div className="space-y-2">
                  {[0, 1, 2].map(i => (
                    <div key={i} className="flex items-center gap-2.5">
                      <Skeleton className="w-7 h-7 rounded-full shrink-0" />
                      <Skeleton className="h-4 flex-1" />
                    </div>
                  ))}
                </div>
              ) : reactionHistory.length === 0 ? (
                <p className="text-sm text-muted-foreground" data-testid="text-no-reactions">
                  No reactions yet. When friends emote at you, they'll show up here.
                </p>
              ) : (
                <>
                  <div className="space-y-1.5">
                    {reactionHistory.map((e: any) => {
                      const meta = EMOTE_META(e.emote);
                      const Icon = meta.Icon;
                      return (
                        <div key={e.id} className="flex items-center gap-2.5 text-sm" data-testid={`history-emote-${e.id}`}>
                          <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: `${meta.color}22` }}>
                            <Icon className="w-3.5 h-3.5" style={{ color: meta.color }} />
                          </div>
                          <span className="flex-1 min-w-0">
                            <span className="font-medium">{e.senderName}</span>
                            <span className="text-muted-foreground"> sent you a {meta.name}</span>
                          </span>
                          {e.createdAt && <span className="text-xs text-muted-foreground shrink-0">{timeAgo(e.createdAt)}</span>}
                        </div>
                      );
                    })}
                  </div>
                  {historyHasMore && (
                    <div className="flex justify-center mt-3">
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1.5"
                        disabled={historyLoading}
                        onClick={() => loadReactionHistory(false)}
                        data-testid="button-load-more-reactions"
                      >
                        {historyLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        Load more
                      </Button>
                    </div>
                  )}
                </>
              )}
            </Card>

            <div className="rounded-xl border border-border overflow-hidden"
              style={{ background: "linear-gradient(160deg, hsl(var(--card)) 0%, hsl(var(--primary) / 0.06) 100%)", minHeight: 300 }}>
              <div className="p-6">
                {/* Avatar stage */}
                <div className="flex items-end justify-center gap-8 flex-wrap py-4 min-h-[180px]">
                  {/* Accepted friends' avatars */}
                  {friendAvatars.filter((fa: any) => fa.config).map((fa: any) => {
                    const friendAppearance = resolveAvatarSocial(fa.config);
                    const friendName = fa.user.firstName || fa.user.username;
                    return (
                      <div key={fa.user.id} className="flex flex-col items-center gap-2" data-testid={`playspace-friend-${fa.user.id}`}>
                        <Popover>
                          <PopoverTrigger asChild>
                            <button
                              type="button"
                              className="relative rounded-md hover-elevate active-elevate-2 p-1"
                              data-testid={`button-emote-target-${fa.user.id}`}
                            >
                              <ReactionOverlay targetId={fa.user.id} />
                              <AvatarDisplay appearance={friendAppearance} size="md" />
                            </button>
                          </PopoverTrigger>
                          <PopoverContent className="w-56 p-3" align="center">
                            <p className="text-xs font-semibold mb-2">Emote at {friendName}</p>
                            {myOwnedEmotes.length === 0 ? (
                              <Link href="/avatar">
                                <Button size="sm" variant="outline" className="w-full">Buy Emotes in Shop</Button>
                              </Link>
                            ) : (
                              <div className="grid grid-cols-2 gap-1.5">
                                {myOwnedEmotes.map((item: any) => {
                                  const Icon = EMOTE_ICONS[item.style] || Smile;
                                  return (
                                    <Button
                                      key={item.id}
                                      size="sm"
                                      variant="outline"
                                      className="justify-start gap-1.5"
                                      disabled={sendEmoteMutation.isPending}
                                      onClick={() => sendEmoteMutation.mutate({ recipientId: fa.user.id, emote: item.style })}
                                      data-testid={`button-send-emote-${item.style}-${fa.user.id}`}
                                    >
                                      <Icon className="w-3.5 h-3.5" style={{ color: item.color }} />
                                      <span className="text-xs truncate">{item.name}</span>
                                    </Button>
                                  );
                                })}
                              </div>
                            )}
                          </PopoverContent>
                        </Popover>
                        <div className="text-center">
                          <p className="text-xs font-semibold">{friendName}</p>
                          <p className="text-xs text-muted-foreground">Lv {fa.user.currentLevel || 1}</p>
                        </div>
                      </div>
                    );
                  })}

                  {/* My avatar (you) */}
                  <div className="flex flex-col items-center gap-2" data-testid="playspace-my-avatar">
                    <div className="relative">
                      <ReactionOverlay targetId={myId} />
                      <AvatarDisplay
                        appearance={{ ...(myAvatarAppearance || resolveAppearance(null)), emote: myActiveEmote }}
                        size="lg" />
                      <div className="absolute -top-2 -right-2 bg-primary text-primary-foreground text-[10px] px-1.5 py-0.5 rounded-full font-bold leading-tight">
                        YOU
                      </div>
                    </div>
                    <div className="text-center">
                      <p className="text-xs font-semibold">{myAvatarConfig?.avatarName || (authUser as any)?.firstName || "Hero"}</p>
                      <p className="text-xs text-muted-foreground">Lv {(authUser as any)?.currentLevel || 1}</p>
                    </div>
                  </div>

                  {friendAvatars.length === 0 && (
                    <div className="text-center text-muted-foreground py-4">
                      <Users className="w-10 h-10 mx-auto mb-2 opacity-20" />
                      <p className="text-sm">No friends in the space yet.</p>
                      <p className="text-xs">Add friends to see them here!</p>
                    </div>
                  )}
                </div>

                {/* Emote toolbar */}
                <div className="border-t border-border/50 pt-4 mt-2">
                  <p className="text-xs text-muted-foreground mb-2 text-center">Strike a pose</p>
                  <div className="flex items-center justify-center gap-2 flex-wrap">
                    <Button size="sm" variant={!myActiveEmote ? "default" : "outline"} onClick={() => setMyActiveEmote(null)} data-testid="button-emote-none-ps">
                      Idle
                    </Button>
                    {myOwnedEmotes.map((item: any) => (
                      <Button key={item.id} size="sm"
                        variant={myActiveEmote === item.style ? "default" : "outline"}
                        onClick={() => setMyActiveEmote(myActiveEmote === item.style ? null : item.style)}
                        data-testid={`button-emote-ps-${item.id}`}>
                        {item.name}
                      </Button>
                    ))}
                    {myOwnedEmotes.length === 0 && (
                      <Link href="/avatar">
                        <Button size="sm" variant="outline">Buy Emotes in Shop</Button>
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
