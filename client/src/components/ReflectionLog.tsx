import { useState, useEffect } from "react";
import { BookOpen, ChevronDown, ChevronUp } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

export default function ReflectionLog() {
  const { toast } = useToast();
  const today = new Date().toISOString().split('T')[0];
  const [reflection, setReflection] = useState("");
  const [showHistory, setShowHistory] = useState(false);

  const { data: todayReflection } = useQuery<any>({
    queryKey: ['/api/reflections', today],
  });

  const { data: recentReflections = [] } = useQuery<any[]>({
    queryKey: ['/api/reflections/recent/7'],
    enabled: showHistory,
  });

  useEffect(() => {
    if (todayReflection) {
      setReflection(todayReflection.content);
    }
  }, [todayReflection]);

  const saveReflectionMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/reflections', {
        content: reflection,
        reflectionDate: today,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/reflections', today] });
      queryClient.invalidateQueries({ queryKey: ['/api/reflections/recent/7'] });
      toast({
        title: "Reflection saved",
        description: "Your thoughts have been recorded.",
      });
    },
  });

  const handleSave = () => {
    if (reflection.trim()) {
      saveReflectionMutation.mutate();
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <Card className="p-6">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="text-lg font-semibold">Daily Reflection</h3>
              <p className="text-sm text-muted-foreground">What went well today?</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowHistory(!showHistory)}
            data-testid="button-toggle-history"
          >
            {showHistory ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            History
          </Button>
        </div>

        <Textarea
          placeholder="Write 1-2 sentences about your day..."
          value={reflection}
          onChange={(e) => setReflection(e.target.value)}
          className="min-h-24 resize-none"
          data-testid="input-reflection"
        />

        <Button 
          onClick={handleSave} 
          disabled={!reflection.trim() || saveReflectionMutation.isPending}
          data-testid="button-save-reflection"
        >
          {saveReflectionMutation.isPending ? "Saving..." : "Save Reflection"}
        </Button>

        {showHistory && recentReflections.length > 0 && (
          <div className="space-y-3 pt-4 border-t">
            <h4 className="text-sm font-medium text-muted-foreground">Previous Reflections</h4>
            {recentReflections
              .filter((r: any) => r.reflectionDate !== today)
              .slice(0, 5)
              .map((r: any) => (
                <div key={r.id} className="p-3 rounded-lg bg-muted/50 space-y-1">
                  <Badge variant="outline" className="text-xs">
                    {formatDate(r.reflectionDate)}
                  </Badge>
                  <p className="text-sm">{r.content}</p>
                </div>
              ))}
          </div>
        )}
      </div>
    </Card>
  );
}
