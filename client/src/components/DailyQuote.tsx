import { RefreshCw, Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useState } from "react";

const quotes = [
  { text: "Every level up in real life makes you stronger in every game.", author: "Level Up IRL" },
  { text: "The best player doesn't just master the game—they master themselves.", author: "Ancient Proverb" },
  { text: "Small daily wins create legendary achievements.", author: "Level Up IRL" },
  { text: "Your body is your main character. Keep it buffed.", author: "Fitness Wisdom" },
  { text: "Mental health is your best armor. Don't neglect it.", author: "Level Up IRL" },
  { text: "Balance is the ultimate power-up.", author: "Life Strategy" },
];

export default function DailyQuote() {
  const [currentQuote, setCurrentQuote] = useState(quotes[0]);

  const refreshQuote = () => {
    const newQuote = quotes[Math.floor(Math.random() * quotes.length)];
    setCurrentQuote(newQuote);
    console.log('Quote refreshed');
  };

  return (
    <Card className="p-6 border-l-4 border-l-primary">
      <div className="flex items-start gap-4">
        <div className="flex-shrink-0">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-primary" />
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <blockquote className="text-lg italic text-foreground leading-relaxed">
            "{currentQuote.text}"
          </blockquote>
          <p className="text-sm text-muted-foreground mt-2">— {currentQuote.author}</p>
        </div>
        <Button
          size="icon"
          variant="ghost"
          onClick={refreshQuote}
          data-testid="button-refresh-quote"
          className="flex-shrink-0"
        >
          <RefreshCw className="w-4 h-4" />
        </Button>
      </div>
    </Card>
  );
}
