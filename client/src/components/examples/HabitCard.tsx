import HabitCard from '../HabitCard';

export default function HabitCardExample() {
  return (
    <div className="space-y-4 p-4">
      <HabitCard
        id="1"
        title="30-minute workout"
        xpValue={50}
        icon="workout"
        streak={5}
      />
      <HabitCard
        id="2"
        title="10-minute meditation"
        xpValue={25}
        icon="meditation"
        streak={3}
      />
      <HabitCard
        id="3"
        title="Gaming in moderation"
        xpValue={30}
        icon="gaming"
        completed={true}
      />
    </div>
  );
}
