import { useState, useEffect } from "react";
import { BookOpen, ChevronDown, ChevronUp } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

interface ReflectionLogProps {
  todayReflection: any;
  recentReflections: any[];
  onSaveReflection: (data: { content: string; reflectionDate: string }) => void;
}

export default function ReflectionLog({ todayReflection, recentReflections, onSaveReflection }: ReflectionLogProps) {
  const { toast } = useToast();
  const today = new Date().toISOString().split('T')[0];
  const [reflection, setReflection] = useState("");
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    if (todayReflection) {
      setReflection(todayReflection.content);
    }
  }, [todayReflection]);

  const handleSave = () => {
    if (!reflection.trim()) {
      toast({
        title: "Empty reflection",
        description: "Write something before saving!",
        variant: "destructive",
      });
      return;
    }

    onSaveReflection({
      content: reflection,
      reflectionDate: today,
    });

    toast({
      title: "Reflection saved!",
      description: "Your thoughts have been recorded.",
    });
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <Card className="p-6">
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h3 className="text-lg font-semibold">Daily Reflection</h3>
            <p className="text-sm text-muted-foreground">Record your wins & thoughts</p>
          </div>
        </div>

        <Textarea
          placeholder="What went well today? What did you learn? What are you grateful for?"
          value={reflection}
          onChange={(e) => setReflection(e.target.value)}
          className="min-h-[120px] resize-none"
          data-testid="input-reflection"
        />

        <Button
          onClick={handleSave}
          className="w-full"
          data-testid="button-save-reflection"
        >
          Save Reflection
        </Button>

        {recentReflections.length > 0 && (
          <div className="pt-4 border-t">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowHistory(!showHistory)}
              className="w-full justify-between"
              data-testid="button-toggle-history"
            >
              <span>Past Reflections ({recentReflections.length})</span>
              {showHistory ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </Button>

            {showHistory && (
              <div className="mt-3 space-y-3 max-h-[300px] overflow-y-auto">
                {recentReflections.map((r) => (
                  <div key={r.id} className="p-3 rounded-lg bg-muted/50 space-y-1" data-testid={`reflection-${r.id}`}>
                    <p className="text-xs text-muted-foreground">{formatDate(r.reflectionDate)}</p>
                    <p className="text-sm">{r.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
