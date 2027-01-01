"use client";

import { useState } from "react";
import ExercisePlayer from "./exercise-player";
import type { WeightsExerciseData } from "@/lib/workout-player-data";

// A superset (1A/1B, optionally 1C) shows every exercise in the group on
// one page with a tab switcher, instead of forcing the athlete to navigate
// away and back to alternate between them. All are mounted at once (just
// hidden when inactive) so switching tabs never loses in-progress state.
export default function SupersetPlayer({ exercises }: { exercises: WeightsExerciseData[] }) {
  const [active, setActive] = useState(0);

  if (exercises.length === 1) {
    return <ExercisePlayer exercise={exercises[0]} unlocked />;
  }

  return (
    <div>
      <div className="mb-4 flex gap-2">
        {exercises.map((ex, i) => (
          <button
            key={ex.id}
            type="button"
            onClick={() => setActive(i)}
            className={`flex-1 truncate rounded-full border px-3 py-2 text-sm font-semibold transition ${
              i === active
                ? "border-gold bg-gold/15 text-gold"
                : "border-stone-700 text-stone-400 hover:text-cream"
            }`}
          >
            {ex.displayLabel ?? i + 1}. {ex.displayName}
          </button>
        ))}
      </div>
      {exercises.map((ex, i) => (
        <div key={ex.id} className={i === active ? "" : "hidden"}>
          <ExercisePlayer exercise={ex} unlocked />
        </div>
      ))}
    </div>
  );
}
