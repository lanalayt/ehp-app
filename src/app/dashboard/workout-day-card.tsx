"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CalendarCheck,
  ChevronRight,
  Dumbbell,
  Flag,
  Play,
  Repeat,
  Timer,
  Trophy,
  X,
} from "lucide-react";
import { formatDate } from "@/lib/dates";
import { repeatWorkout } from "./actions";

type WarmupItem = { id: string; name: string; repsOrDistance: string | null };
type WeightsExercise = {
  id: string;
  displayLabel: string | null;
  displayName: string;
  targetSets: number;
  targetReps: string;
  targetWeight: string | null;
  targetPercent: number | null;
  isTimed: boolean;
};
type ConditioningSummary = {
  name: string | null;
  format: string;
  timeCapMinutes: number | null;
  rounds: number | null;
  workSeconds: number | null;
  restSeconds: number | null;
  movements: { id: string; name: string; repsOrDistance: string | null }[];
};

export default function WorkoutDayCard({
  workoutId,
  title,
  date,
  notes,
  isFuture,
  totalVolume,
  totalSets,
  loggedSets,
  warmupItems,
  weightsExercises,
  conditioning,
}: {
  workoutId: string;
  title: string;
  date: string;
  notes: string | null;
  isFuture: boolean;
  totalVolume: number;
  totalSets: number;
  loggedSets: number;
  warmupItems: WarmupItem[];
  weightsExercises: WeightsExercise[];
  conditioning: ConditioningSummary | null;
}) {
  const [open, setOpen] = useState(false);
  const hasSummary = totalVolume > 0 || loggedSets > 0;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-stone-800 bg-gradient-to-br from-stone-900 to-black p-6 text-left transition hover:border-gold/50"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gold">
            <CalendarCheck className="h-4 w-4" />
            {formatDate(date, { weekday: "long", month: "long", day: "numeric" })}
          </div>
          <h1 className="font-display mt-1 truncate text-3xl tracking-wide text-cream">
            {title.toUpperCase()}
          </h1>
          {hasSummary ? (
            <p className="mt-1 text-sm text-stone-400">
              {totalVolume > 0 && (
                <span className="font-semibold text-gold">
                  {Math.round(totalVolume).toLocaleString()} lb
                </span>
              )}
              {totalVolume > 0 && totalSets > 0 ? " · " : ""}
              {totalSets > 0 && `${loggedSets}/${totalSets} sets logged`}
            </p>
          ) : (
            <p className="mt-1 text-sm text-stone-400">
              {isFuture ? "Scheduled — tap to view" : "Tap to view workout"}
            </p>
          )}
        </div>
        <ChevronRight className="h-5 w-5 shrink-0 text-stone-500" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 sm:items-center sm:p-4"
          onClick={() => setOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90vh] w-full flex-col overflow-y-auto rounded-t-2xl border border-stone-800 bg-stone-900 p-6 sm:max-w-lg sm:rounded-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-gold">
                  {formatDate(date, { weekday: "long", month: "long", day: "numeric" })}
                </p>
                <h2 className="font-display text-3xl tracking-wide text-cream">
                  {title.toUpperCase()}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-stone-700 text-stone-400 transition hover:border-gold hover:text-gold"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {notes && <p className="mt-2 text-sm text-stone-400">{notes}</p>}

            {hasSummary && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-gold/30 bg-gold/5 p-3">
                <Trophy className="h-4 w-4 shrink-0 text-gold" />
                <p className="text-sm text-stone-300">
                  {totalVolume > 0 && (
                    <span className="font-semibold text-gold">
                      {Math.round(totalVolume).toLocaleString()} lb moved
                    </span>
                  )}
                  {totalVolume > 0 && totalSets > 0 ? " · " : ""}
                  {totalSets > 0 && `${loggedSets}/${totalSets} sets logged`}
                </p>
              </div>
            )}

            {warmupItems.length > 0 && (
              <div className="mt-4">
                <div className="flex items-center gap-2">
                  <Flag className="h-4 w-4 text-gold" />
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-stone-300">
                    Warmup
                  </h3>
                </div>
                <ul className="mt-2 flex flex-col gap-1.5">
                  {warmupItems.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <span className="flex items-center gap-2 text-cream">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                        {item.name}
                      </span>
                      {item.repsOrDistance && (
                        <span className="shrink-0 text-stone-400">{item.repsOrDistance}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {weightsExercises.length > 0 && (
              <div className="mt-4">
                <div className="flex items-center gap-2">
                  <Dumbbell className="h-4 w-4 text-gold" />
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-stone-300">
                    Weights
                  </h3>
                </div>
                <ul className="mt-2 flex flex-col gap-1.5">
                  {weightsExercises.map((ex) => (
                    <li key={ex.id} className="flex items-center justify-between gap-3 text-sm">
                      <span className="text-cream">
                        {ex.displayLabel && (
                          <span className="mr-1.5 text-gold">{ex.displayLabel}.</span>
                        )}
                        {ex.displayName}
                      </span>
                      <span className="shrink-0 text-stone-400">
                        {ex.targetSets} × {ex.targetReps}
                        {ex.isTimed ? "s" : ""}
                        {ex.targetWeight ? ` @ ${ex.targetWeight}` : ""}
                        {ex.targetPercent ? ` @ ${ex.targetPercent}%` : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {conditioning && (
              <div className="mt-4">
                <div className="flex items-center gap-2">
                  <Timer className="h-4 w-4 text-gold" />
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-stone-300">
                    Conditioning{conditioning.name ? ` — ${conditioning.name}` : ""}
                  </h3>
                </div>
                <p className="mt-1 text-sm font-medium text-gold">{conditioning.format}</p>
                <p className="text-sm text-stone-400">
                  {[
                    conditioning.timeCapMinutes && `${conditioning.timeCapMinutes} min cap`,
                    conditioning.rounds && `${conditioning.rounds} rounds`,
                    conditioning.workSeconds && `${conditioning.workSeconds}s work`,
                    conditioning.restSeconds && `${conditioning.restSeconds}s rest`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {conditioning.movements.length > 0 && (
                  <ul className="mt-2 flex flex-col gap-1.5">
                    {conditioning.movements.map((m) => (
                      <li key={m.id} className="flex items-center justify-between gap-3 text-sm">
                        <span className="text-cream">{m.name}</span>
                        {m.repsOrDistance && (
                          <span className="shrink-0 text-stone-400">{m.repsOrDistance}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <div className="mt-6 flex flex-col gap-2">
              <Link
                href={`/dashboard/play/${workoutId}`}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gold px-6 py-4 text-lg font-bold text-black shadow-[0_0_25px_rgba(201,159,92,0.4)] transition hover:brightness-110"
              >
                <Play className="h-5 w-5" fill="currentColor" />
                {hasSummary ? "Keep Going" : "Start Workout"}
              </Link>
              {hasSummary && (
                <form action={repeatWorkout}>
                  <input type="hidden" name="workoutId" value={workoutId} />
                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-stone-700 px-4 py-2.5 text-sm font-semibold text-cream transition hover:border-gold hover:text-gold"
                  >
                    <Repeat className="h-4 w-4" />
                    Repeat Workout
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
