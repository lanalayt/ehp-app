"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { logSets } from "./actions";

type ExistingLog = { set_number: number; reps_completed: number | null; weight_used: number | null };

export default function SetLogger({
  workoutExerciseId,
  targetSets,
  existingLogs,
  recommendedWeight,
}: {
  workoutExerciseId: string;
  targetSets: number;
  existingLogs: ExistingLog[];
  recommendedWeight?: number | null;
}) {
  const [saved, setSaved] = useState(false);

  function logByNumber(n: number) {
    return existingLogs.find((l) => l.set_number === n);
  }

  return (
    <form
      action={async (formData) => {
        setSaved(false);
        await logSets(formData);
        setSaved(true);
      }}
      className="mt-4 flex flex-col gap-2"
    >
      <input type="hidden" name="workoutExerciseId" value={workoutExerciseId} />
      <input type="hidden" name="setCount" value={targetSets} />

      {Array.from({ length: targetSets }, (_, i) => i + 1).map((setNum) => {
        const existing = logByNumber(setNum);
        return (
          <div key={setNum} className="flex items-center gap-2">
            <span className="w-14 text-sm text-stone-500">Set {setNum}</span>
            <input
              type="number"
              name={`reps-${setNum}`}
              placeholder="reps"
              defaultValue={existing?.reps_completed ?? ""}
              className="w-20 rounded-md border border-stone-700 bg-black px-2 py-1.5 text-sm text-cream outline-none placeholder:text-stone-600 focus:border-gold"
            />
            <input
              type="number"
              step="0.5"
              name={`weight-${setNum}`}
              placeholder={recommendedWeight ? String(recommendedWeight) : "weight"}
              defaultValue={existing?.weight_used ?? ""}
              className="w-24 rounded-md border border-stone-700 bg-black px-2 py-1.5 text-sm text-cream outline-none placeholder:text-stone-600 focus:border-gold"
            />
            {existing && <Check className="h-4 w-4 text-gold" />}
          </div>
        );
      })}

      <button
        type="submit"
        className="mt-1 w-fit rounded-md bg-gold px-4 py-1.5 text-sm font-semibold text-black transition hover:brightness-110"
      >
        Save
      </button>
      {saved && <span className="text-sm text-gold">Saved</span>}
    </form>
  );
}
