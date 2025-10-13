import CreateHabitDialog from '../CreateHabitDialog';

export default function CreateHabitDialogExample() {
  return <CreateHabitDialog onCreateHabit={(habit) => console.log('Created:', habit)} />;
}
