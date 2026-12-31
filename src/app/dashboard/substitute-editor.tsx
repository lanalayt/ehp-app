"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { searchExercises } from "@/lib/exercise-search";
import { toggleSubstitute } from "./actions";
import { inputClass } from "./assign-to-select";
import type { ExerciseRow } from "./exercise-library";

const chip =
  "flex items-center gap-1 rounded-full border px-3 py-1 text-xs transition disabled:opacity-50";

export default function SubstituteEditor({
  exercise,
  exercises,
}: {
  exercise: ExerciseRow;
  exercises: ExerciseRow[];
}) {
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const chosen = exercises.filter((e) => exercise.substituteIds.includes(e.id));
  const matches = query.trim()
    ? searchExercises(exercises, query)
        .filter((e) => e.id !== exercise.id && !exercise.substituteIds.includes(e.id))
        .slice(0, 12)
    : [];

  async function toggle(id: string, enabled: boolean) {
    setSaving(true);
    setFailed(false);
    try {
      await toggleSubstitute(exercise.id, id, enabled);
    } catch {
      setFailed(true);
    }
    setSaving(false);
  }

  return (
    <div className="mt-4">
      <p className="text-xs font-medium text-stone-300">Substitutes</p>
      {chosen.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {chosen.map((e) => (
            <button
              key={e.id}
              type="button"
              disabled={saving}
              onClick={() => toggle(e.id, false)}
              aria-label={`Remove ${e.name}`}
              className={`${chip} border-gold bg-gold/15 text-gold`}
            >
              {e.name}
              <X className="h-3 w-3" />
            </button>
          ))}
        </div>
      )}
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search for a lift to add"
        aria-label={`Search substitutes for ${exercise.name}`}
        className={`${inputClass} mt-2 w-full py-1 text-xs`}
      />
      {matches.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {matches.map((e) => (
            <button
              key={e.id}
              type="button"
              disabled={saving}
              onClick={() => toggle(e.id, true)}
              aria-label={`Add ${e.name}`}
              className={`${chip} border-stone-700 text-stone-400 hover:border-gold hover:text-gold`}
            >
              <Plus className="h-3 w-3" />
              {e.name}
            </button>
          ))}
        </div>
      )}
      {query.trim() && matches.length === 0 && (
        <p className="mt-2 text-xs text-stone-400">No other lifts match.</p>
      )}
      {failed && (
        <p role="alert" className="mt-1 text-xs text-red-400">
          Couldn&apos;t save that. Please try again.
        </p>
      )}
    </div>
  );
}
