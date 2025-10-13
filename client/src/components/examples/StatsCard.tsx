import StatsCard from '../StatsCard';
import { Flame, Trophy, Target } from 'lucide-react';

export default function StatsCardExample() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4">
      <StatsCard title="Current Streak" value="7 days" icon={Flame} iconColor="text-orange-500" />
      <StatsCard title="Total XP" value="2,450" icon={Trophy} iconColor="text-primary" />
      <StatsCard title="Habits Completed" value="42" icon={Target} iconColor="text-chart-3" />
    </div>
  );
}
