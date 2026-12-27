"use client";

import { useState } from "react";
import { Repeat } from "lucide-react";
import { substituteExercise } from "./actions";
import { inputClass } from "./assign-to-select";

type Option = { id: string; name: string };

export default function SubstituteLiftPicker({
  workoutExerciseId,
  originalName,
  options,
  currentSubstituteId,
}: {
  workoutExerciseId: string;
  originalName: string;
  options: Option[];
  currentSubstituteId: string | null;
}) {
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      action={async (formData) => {
        setError(null);
        const value = String(formData.get("newExerciseId") || "");
        const result = await substituteExercise(workoutExerciseId, value || null);
        if (result.error) setError(result.error);
      }}
      className="mt-2 flex items-center gap-2"
    >
      <Repeat className="h-3.5 w-3.5 shrink-0 text-stone-500" />
      <select
        name="newExerciseId"
        defaultValue={currentSubstituteId ?? ""}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className={`${inputClass} py-1 text-xs`}
      >
        <option value="">{originalName} (as prescribed)</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            Swap for {o.name}
          </option>
        ))}
      </select>
      {error && <span className="text-xs text-red-400">{error}</span>}
    </form>
  );
}
