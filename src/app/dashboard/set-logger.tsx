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
  targetPercent,
}: {
  workoutExerciseId: string;
  targetSets: number;
  existingLogs: ExistingLog[];
  recommendedWeight?: number | null;
  targetPercent?: number | null;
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
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${
                existing
                  ? "border-gold bg-gold text-black"
                  : "border-stone-700 text-stone-400"
              }`}
            >
              {setNum}
            </span>
            {targetPercent && (
              <span className="rounded-full bg-stone-800 px-2 py-1 text-xs font-semibold text-gold">
                {targetPercent}%
              </span>
            )}
            <input
              type="number"
              name={`reps-${setNum}`}
              placeholder="reps"
              defaultValue={existing?.reps_completed ?? ""}
              className="w-20 rounded-full border border-stone-700 bg-black px-3 py-1.5 text-sm text-cream outline-none placeholder:text-stone-600 focus:border-gold"
            />
            <input
              type="number"
              step="0.5"
              name={`weight-${setNum}`}
              placeholder={recommendedWeight ? String(recommendedWeight) : "weight"}
              defaultValue={existing?.weight_used ?? ""}
              className="w-24 rounded-full border border-stone-700 bg-black px-3 py-1.5 text-sm text-cream outline-none placeholder:text-stone-600 focus:border-gold"
            />
            {existing && <Check className="h-4 w-4 shrink-0 text-gold" />}
          </div>
        );
      })}

      <button
        type="submit"
        className="mt-1 w-fit rounded-full bg-gold px-4 py-1.5 text-sm font-semibold text-black transition hover:brightness-110"
      >
        Save
      </button>
      {saved && <span className="text-sm text-gold">Saved</span>}
    </form>
  );
}
