import { useState } from "react";
import { Plus, Target, Dumbbell, Brain, Gamepad2, Sword, Shield, Star, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

const icons = [
  { value: "target",     label: "Target",     icon: Target    },
  { value: "workout",    label: "Workout",    icon: Dumbbell  },
  { value: "meditation", label: "Meditation", icon: Brain     },
  { value: "gaming",     label: "Gaming",     icon: Gamepad2  },
];

type QuestType = "daily" | "side" | "boss";

const QUEST_TYPES: { value: QuestType; label: string; description: string; multiplier: number; icon: typeof Star; color: string }[] = [
  { value: "daily", label: "Daily Quest",  description: "Recurring habit — do it every day",    multiplier: 1,   icon: Star,   color: "text-chart-1" },
  { value: "side",  label: "Side Quest",   description: "Optional challenge — +20% bonus XP",   multiplier: 1.2, icon: Shield, color: "text-chart-2" },
  { value: "boss",  label: "Boss Battle",  description: "Major goal — +50% bonus XP",           multiplier: 1.5, icon: Sword,  color: "text-chart-4" },
];

interface CreateHabitDialogProps {
  onCreateHabit?: (habit: { title: string; xpValue: number; icon: string; questType: QuestType }) => void;
}

export default function CreateHabitDialog({ onCreateHabit }: CreateHabitDialogProps) {
  const [open, setOpen]           = useState(false);
  const [title, setTitle]         = useState("");
  const [xpValue, setXpValue]     = useState("50");
  const [icon, setIcon]           = useState("target");
  const [questType, setQuestType] = useState<QuestType>("daily");

  const selectedQuest = QUEST_TYPES.find(q => q.value === questType)!;
  const QIcon = selectedQuest.icon;
  const effectiveXP = Math.floor((parseInt(xpValue) || 50) * selectedQuest.multiplier);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreateHabit?.({ title, xpValue: parseInt(xpValue) || 50, icon, questType });
    setOpen(false);
    setTitle("");
    setXpValue("50");
    setIcon("target");
    setQuestType("daily");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg" className="gap-2" data-testid="button-create-habit">
          <Plus className="w-5 h-5" />
          New Quest
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create New Quest</DialogTitle>
          <DialogDescription>
            Define your quest type, base XP reward, and icon. Boss Battles give 50% bonus XP.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="title">Quest Name</Label>
              <Input
                id="title"
                placeholder="e.g., 30-minute workout"
                value={title}
                onChange={e => setTitle(e.target.value)}
                data-testid="input-habit-title"
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Quest Type</Label>
              <div className="grid grid-cols-3 gap-2">
                {QUEST_TYPES.map(qt => {
                  const Icon = qt.icon;
                  return (
                    <button
                      key={qt.value}
                      type="button"
                      onClick={() => setQuestType(qt.value)}
                      className={`flex flex-col items-center gap-1 p-3 rounded-md border text-center transition-colors
                        ${questType === qt.value
                          ? 'border-primary bg-primary/10'
                          : 'border-border bg-muted/30 hover-elevate'}
                      `}
                      data-testid={`button-quest-type-${qt.value}`}
                    >
                      <Icon className={`w-5 h-5 ${qt.color}`} />
                      <span className="text-xs font-medium leading-tight">{qt.label}</span>
                      {qt.multiplier > 1 && (
                        <Badge variant="secondary" className="text-xs px-1 py-0">×{qt.multiplier}</Badge>
                      )}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Info className="w-3 h-3 flex-shrink-0" />
                {selectedQuest.description}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="xp">Base XP</Label>
                <Input
                  id="xp"
                  type="number"
                  placeholder="50"
                  value={xpValue}
                  onChange={e => setXpValue(e.target.value)}
                  data-testid="input-habit-xp"
                  required
                  min="1"
                  max="500"
                />
              </div>
              <div className="space-y-2">
                <Label>Effective XP</Label>
                <div className="flex items-center h-9 px-3 rounded-md border border-border bg-muted/30">
                  <span className="font-mono font-bold text-chart-3 text-sm">+{effectiveXP} XP</span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="icon">Icon</Label>
              <Select value={icon} onValueChange={setIcon}>
                <SelectTrigger id="icon" data-testid="select-habit-icon">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {icons.map(item => (
                    <SelectItem key={item.value} value={item.value}>
                      <div className="flex items-center gap-2">
                        <item.icon className="w-4 h-4" />
                        {item.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button type="submit" data-testid="button-submit-habit">
              <QIcon className="w-4 h-4 mr-2" />
              Create {selectedQuest.label}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
