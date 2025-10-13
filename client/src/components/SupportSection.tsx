import { Heart, Coffee, Crown } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function SupportSection() {
  return (
    <Card className="p-6">
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-pink-500/20 flex items-center justify-center">
            <Heart className="w-5 h-5 text-pink-500" />
          </div>
          <div>
            <h3 className="text-lg font-semibold">Support Level Up IRL</h3>
            <p className="text-sm text-muted-foreground">Help us build amazing features</p>
          </div>
        </div>

        <div className="space-y-3">
          <Card className="p-4 bg-muted/50 hover-elevate">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1 flex-1">
                <div className="flex items-center gap-2">
                  <Coffee className="w-5 h-5 text-amber-500" />
                  <h4 className="font-semibold">Buy us a coffee</h4>
                  <Badge variant="outline" className="text-xs">Coming Soon</Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  Support development with a one-time donation
                </p>
              </div>
              <Button variant="outline" disabled data-testid="button-coffee">
                Soon
              </Button>
            </div>
          </Card>

          <Card className="p-4 bg-muted/50 hover-elevate">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1 flex-1">
                <div className="flex items-center gap-2">
                  <Crown className="w-5 h-5 text-yellow-500" />
                  <h4 className="font-semibold">Premium Features</h4>
                  <Badge variant="outline" className="text-xs">Coming Soon</Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  Unlock advanced analytics, custom themes, and more
                </p>
              </div>
              <Button variant="outline" disabled data-testid="button-premium">
                Soon
              </Button>
            </div>
          </Card>
        </div>

        <p className="text-xs text-muted-foreground text-center pt-2">
          Your support helps us keep Level Up IRL free and continuously improving! 🚀
        </p>
      </div>
    </Card>
  );
}
