import ExercisePlayer from "./exercise-player";
import type { WeightsExerciseData } from "@/lib/workout-player-data";

// A superset (1A/1B, optionally 1C) shows every exercise in the group
// stacked on one page, so the athlete can see the whole pairing at once
// instead of switching back and forth.
export default function SupersetPlayer({ exercises }: { exercises: WeightsExerciseData[] }) {
  if (exercises.length === 1) {
    return <ExercisePlayer exercise={exercises[0]} unlocked />;
  }

  return (
    <div className="flex flex-col gap-8">
      {exercises.map((ex, i) => (
        <div key={ex.id} className={i > 0 ? "border-t border-stone-800 pt-8" : ""}>
          <ExercisePlayer exercise={ex} unlocked />
        </div>
      ))}
    </div>
  );
}
