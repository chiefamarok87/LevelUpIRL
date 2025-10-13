import { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  iconColor?: string;
}

export default function StatsCard({ title, value, icon: Icon, iconColor = "text-primary" }: StatsCardProps) {
  return (
    <Card className="p-6">
      <div className="flex items-center gap-4">
        <div className="flex-shrink-0">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
            <Icon className={`w-6 h-6 ${iconColor}`} />
          </div>
        </div>
        <div>
          <p className="text-3xl font-bold font-display text-primary">{value}</p>
          <p className="text-sm text-muted-foreground uppercase tracking-wide">{title}</p>
        </div>
      </div>
    </Card>
  );
}
