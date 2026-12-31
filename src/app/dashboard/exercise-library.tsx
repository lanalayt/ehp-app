"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { searchExercises } from "@/lib/exercise-search";
import { inputClass } from "./assign-to-select";
import ExerciseVideoForm from "./exercise-video-form";
import SubstituteEditor from "./substitute-editor";

export type ExerciseRow = {
  id: string;
  name: string;
  category: string | null;
  equipment: string | null;
  videoId: string | null;
  substituteIds: string[];
};

const PAGE = 25;

function optionsOf(values: (string | null)[]) {
  return Array.from(new Set(values.filter((v) => v !== null))).sort();
}

export default function ExerciseLibrary({ exercises }: { exercises: ExerciseRow[] }) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [equipment, setEquipment] = useState("");
  const [limit, setLimit] = useState(PAGE);

  const categories = optionsOf(exercises.map((e) => e.category));
  const equipmentTypes = optionsOf(exercises.map((e) => e.equipment));

  const matches = searchExercises(exercises, query).filter(
    (e) => (!category || e.category === category) && (!equipment || e.equipment === equipment)
  );

  return (
    <div className="rounded-2xl border border-stone-800 bg-stone-900 p-5">
      <h2 className="font-display text-xl tracking-wide text-cream">EXERCISE LIBRARY</h2>
      <p className="text-sm text-stone-400">
        Every lift you can assign. New ones you type into Weights are added
        automatically. Expand one to set its how-to video and pick which other
        lifts athletes can swap it for.
      </p>

      {exercises.length === 0 ? (
        <p className="mt-3 text-sm text-stone-400">
          Nothing yet — lifts show up here automatically as you assign them.
        </p>
      ) : (
        <>
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(PAGE);
            }}
            placeholder="Search exercises"
            aria-label="Search exercises"
            className={`${inputClass} mt-3 w-full`}
          />
          {categories.length > 0 && (
            <div className="mt-2 grid grid-cols-2 gap-2">
              <select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setLimit(PAGE);
                }}
                aria-label="Category"
                className={`${inputClass} min-w-0`}
              >
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <select
                value={equipment}
                onChange={(e) => {
                  setEquipment(e.target.value);
                  setLimit(PAGE);
                }}
                aria-label="Equipment"
                className={`${inputClass} min-w-0`}
              >
                <option value="">All equipment</option>
                {equipmentTypes.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
          )}

          <p role="status" className="mt-3 text-xs text-stone-400">
            {matches.length} exercise{matches.length === 1 ? "" : "s"}
          </p>

          <ul className="mt-1 flex flex-col divide-y divide-stone-800">
            {matches.slice(0, limit).map((exercise) => {
              const isOpen = expanded === exercise.id;
              return (
                <li key={exercise.id} className="py-2">
                  <button
                    type="button"
                    onClick={() => setExpanded(isOpen ? null : exercise.id)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-3 text-left text-sm"
                  >
                    <span className="min-w-0">
                      <span className="block font-medium text-cream">{exercise.name}</span>
                      {exercise.category && (
                        <span className="block text-xs text-stone-500">
                          {[exercise.category, exercise.equipment].filter(Boolean).join(" · ")}
                        </span>
                      )}
                    </span>
                    <span className="flex shrink-0 items-center gap-2 text-stone-500">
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
                      <SubstituteEditor exercise={exercise} exercises={exercises} />
                    </>
                  )}
                </li>
              );
            })}
          </ul>

          {matches.length > limit && (
            <button
              type="button"
              onClick={() => setLimit((n) => n + PAGE)}
              className="mt-3 w-full rounded-full border border-stone-700 px-4 py-2 text-sm font-medium text-cream transition hover:border-gold hover:text-gold"
            >
              Show more
            </button>
          )}
        </>
      )}
    </div>
  );
}
