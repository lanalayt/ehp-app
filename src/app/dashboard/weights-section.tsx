"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Dumbbell, List, Play } from "lucide-react";
import ExerciseCard from "./exercise-card";
import ExercisePlayer from "./exercise-player";

export type WeightsExerciseData = {
  id: string;
  displayName: string;
  originalName: string;
  wasSubstituted: boolean;
  targetSets: number;
  targetReps: string;
  targetWeight: string | null;
  targetPercent: number | null;
  restSeconds: number | null;
  bestMax: number;
  recommendedWeight: number | null;
  recentSessions: { date: string; weight: number; reps: number }[];
  substituteChoices: { id: string; name: string }[];
  substitutedExerciseId: string | null;
  existingLogs: { set_number: number; reps_completed: number | null; weight_used: number | null }[];
  video: { coachFeedback: string | null } | null;
};

const modeButton = (active: boolean) =>
  `flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition ${
    active ? "bg-gold text-black" : "text-stone-400 hover:text-cream"
  }`;

export default function WeightsSection({
  exercises,
  unlocked,
}: {
  exercises: WeightsExerciseData[];
  unlocked: boolean;
}) {
  const [mode, setMode] = useState<"list" | "play">("list");
  const [index, setIndex] = useState(0);

  const modeToggle = exercises.length > 1 && (
    <div className="flex rounded-full border border-stone-700 p-0.5">
      <button type="button" onClick={() => setMode("list")} className={modeButton(mode === "list")}>
        <List className="h-3.5 w-3.5" />
        List
      </button>
      <button
        type="button"
        onClick={() => {
          setMode("play");
          setIndex(0);
        }}
        className={modeButton(mode === "play")}
      >
        <Play className="h-3.5 w-3.5" />
        One at a time
      </button>
    </div>
  );

  if (mode === "play") {
    return (
      <div className="overflow-hidden rounded-2xl border border-stone-800 bg-black">
        <div
          className="relative overflow-hidden border-b border-stone-800 bg-gradient-to-br from-stone-900 via-black to-black px-5 pb-4 pt-5"
        >
          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                "repeating-linear-gradient(115deg, var(--gold) 0px, var(--gold) 1px, transparent 1px, transparent 60px)",
            }}
          />
          <div className="relative h-1 w-full overflow-hidden rounded-full bg-stone-800">
            <div
              className="h-full rounded-full bg-gold transition-all"
              style={{ width: `${((index + 1) / exercises.length) * 100}%` }}
            />
          </div>
          <div className="relative mt-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Dumbbell className="h-4 w-4 text-gold" />
              <span className="text-xs font-semibold uppercase tracking-widest text-stone-500">
                Exercise {index + 1} of {exercises.length}
              </span>
            </div>
            {modeToggle}
          </div>
        </div>

        <div className="p-5">
          <ExercisePlayer exercise={exercises[index]} unlocked={unlocked} />
        </div>

        <div className="flex items-center justify-between border-t border-stone-800 bg-stone-950 px-5 py-3">
          <button
            type="button"
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            disabled={index === 0}
            className="flex items-center gap-1 text-sm font-medium text-stone-400 transition hover:text-gold disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" />
            Prev
          </button>
          <button
            type="button"
            onClick={() => setIndex((i) => Math.min(exercises.length - 1, i + 1))}
            disabled={index === exercises.length - 1}
            className="flex items-center gap-1 text-sm font-medium text-stone-400 transition hover:text-gold disabled:opacity-30"
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-stone-800 bg-stone-900 p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Dumbbell className="h-4 w-4 text-gold" />
          <h2 className="font-display text-lg tracking-wide text-cream">WEIGHTS</h2>
        </div>
        {modeToggle}
      </div>

      <div className="mt-3 flex flex-col gap-5">
        {exercises.map((exercise) => (
          <div key={exercise.id} className="border-t border-stone-800 pt-4 first:border-t-0 first:pt-0">
            <ExerciseCard exercise={exercise} unlocked={unlocked} />
          </div>
        ))}
      </div>
    </div>
  );
}
