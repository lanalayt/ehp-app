"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { toggleSubstitute } from "./actions";
import ExerciseVideoForm from "./exercise-video-form";

export type ExerciseRow = {
  id: string;
  name: string;
  videoId: string | null;
  substituteIds: string[];
};

export default function ExerciseLibrary({ exercises }: { exercises: ExerciseRow[] }) {
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <div className="rounded-2xl border border-stone-800 bg-stone-900 p-5">
      <h2 className="font-display text-xl tracking-wide text-cream">EXERCISE LIBRARY</h2>
      <p className="text-sm text-stone-400">
        Lifts you&apos;ve typed into Weights so far. Expand one to set its
        how-to video and pick which other lifts athletes can swap it for.
      </p>

      {exercises.length === 0 ? (
        <p className="mt-3 text-sm text-stone-400">
          Nothing yet — lifts show up here automatically as you assign them.
        </p>
      ) : (
        <ul className="mt-3 flex flex-col divide-y divide-stone-800">
          {exercises.map((exercise) => {
            const isOpen = expanded === exercise.id;
            return (
              <li key={exercise.id} className="py-2">
                <button
                  type="button"
                  onClick={() => setExpanded(isOpen ? null : exercise.id)}
                  className="flex w-full items-center justify-between text-left text-sm"
                >
                  <span className="font-medium text-cream">{exercise.name}</span>
                  <span className="flex items-center gap-2 text-stone-500">
                    {exercise.substituteIds.length > 0 && (
                      <span className="text-xs text-gold">
                        {exercise.substituteIds.length} substitute
                        {exercise.substituteIds.length === 1 ? "" : "s"}
                      </span>
                    )}
                    {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </span>
                </button>

                {isOpen && (
                  <>
                    <ExerciseVideoForm
                      key={exercise.videoId}
                      exerciseId={exercise.id}
                      exerciseName={exercise.name}
                      videoId={exercise.videoId}
                    />
                    <p className="mt-4 text-xs font-medium text-stone-300">Substitutes</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {exercises
                        .filter((other) => other.id !== exercise.id)
                        .map((other) => {
                          const checked = exercise.substituteIds.includes(other.id);
                          return (
                            <label
                              key={other.id}
                              className={`cursor-pointer rounded-full border px-3 py-1 text-xs transition ${
                                checked
                                  ? "border-gold bg-gold/15 text-gold"
                                  : "border-stone-700 text-stone-400 hover:border-gold hover:text-gold"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) =>
                                  toggleSubstitute(exercise.id, other.id, e.target.checked)
                                }
                                className="sr-only"
                              />
                              {other.name}
                            </label>
                          );
                        })}
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
