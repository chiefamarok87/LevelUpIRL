import { useState } from "react";
import { Plus, Target, Dumbbell, Brain, Gamepad2 } from "lucide-react";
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

const icons = [
  { value: "target", label: "Target", icon: Target },
  { value: "workout", label: "Workout", icon: Dumbbell },
  { value: "meditation", label: "Meditation", icon: Brain },
  { value: "gaming", label: "Gaming", icon: Gamepad2 },
];

interface CreateHabitDialogProps {
  onCreateHabit?: (habit: { title: string; xpValue: number; icon: string }) => void;
}

export default function CreateHabitDialog({ onCreateHabit }: CreateHabitDialogProps) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [xpValue, setXpValue] = useState("50");
  const [icon, setIcon] = useState("target");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const habit = {
      title,
      xpValue: parseInt(xpValue) || 50,
      icon,
    };
    onCreateHabit?.(habit);
    console.log('Habit created:', habit);
    setOpen(false);
    setTitle("");
    setXpValue("50");
    setIcon("target");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg" className="gap-2" data-testid="button-create-habit">
          <Plus className="w-5 h-5" />
          New Habit
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create New Habit</DialogTitle>
          <DialogDescription>
            Add a new habit to track and earn XP for completing it daily.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="title">Habit Name</Label>
              <Input
                id="title"
                placeholder="e.g., 30-minute workout"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                data-testid="input-habit-title"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="xp">XP Value</Label>
              <Input
                id="xp"
                type="number"
                placeholder="50"
                value={xpValue}
                onChange={(e) => setXpValue(e.target.value)}
                data-testid="input-habit-xp"
                required
                min="1"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="icon">Icon</Label>
              <Select value={icon} onValueChange={setIcon}>
                <SelectTrigger id="icon" data-testid="select-habit-icon">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {icons.map((item) => (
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
              Create Habit
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
