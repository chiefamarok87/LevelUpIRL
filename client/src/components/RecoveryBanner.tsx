import { Flame, ShieldAlert, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

interface RecoveryBannerProps {
  streak: number;
}

export default function RecoveryBanner({ streak }: RecoveryBannerProps) {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div
      className="flex items-center gap-3 rounded-md bg-chart-4/10 border border-chart-4/30 p-4"
      role="alert"
      data-testid="banner-recovery-mode"
    >
      <ShieldAlert className="w-5 h-5 text-chart-4 flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-chart-4">
          Recovery Mode — Streak at risk!
        </p>
        <p className="text-xs text-muted-foreground mt-0.5">
          Your{" "}
          <span className="font-mono font-bold text-orange-500">
            <Flame className="w-3 h-3 inline-block" /> {streak}-day streak
          </span>{" "}
          is in danger. Complete at least one quest today to save it.
        </p>
      </div>
      <Button
        size="icon"
        variant="ghost"
        onClick={() => setDismissed(true)}
        data-testid="button-dismiss-recovery"
        className="flex-shrink-0"
      >
        <X className="w-4 h-4" />
      </Button>
    </div>
  );
}
