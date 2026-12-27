"use client";

import { useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Flag,
  List,
  Play,
  Timer,
  X,
} from "lucide-react";
import ExerciseCard from "./exercise-card";
import ExercisePlayer from "./exercise-player";
import ConditioningLogger from "./conditioning-logger";

export type WarmupItem = { id: string; name: string };

export type ConditioningData = {
  id: string;
  format: string;
  timeCapMinutes: number | null;
  rounds: number | null;
  restSeconds: number | null;
  notes: string | null;
  movements: { id: string; name: string; repsOrDistance: string | null }[];
  existingResult: string | null;
};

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

type Step =
  | { type: "intro" }
  | { type: "warmup" }
  | { type: "weights"; index: number }
  | { type: "conditioning" };

const modeButton = (active: boolean) =>
  `flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition ${
    active ? "bg-gold text-black" : "text-stone-400 hover:text-cream"
  }`;

function WarmupCard({ items }: { items: WarmupItem[] }) {
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const allDone = items.length > 0 && items.every((item) => checked.has(item.id));

  function toggle(id: string) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div>
      <div className="flex items-center gap-2">
        <Flag className="h-4 w-4 text-gold" />
        <h3 className="font-display text-lg tracking-wide text-cream">WARMUP</h3>
      </div>
      <ul className="mt-2 flex flex-col gap-2">
        {items.map((item) => {
          const done = checked.has(item.id);
          return (
            <li key={item.id}>
              <label
                className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 transition ${
                  done ? "border-gold bg-gold/10" : "border-stone-800 bg-black"
                }`}
              >
                <input
                  type="checkbox"
                  checked={done}
                  onChange={() => toggle(item.id)}
                  className="sr-only"
                />
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                    done ? "border-gold bg-gold text-black" : "border-stone-600"
                  }`}
                >
                  {done && <Check className="h-3.5 w-3.5" />}
                </span>
                <span className={`text-sm ${done ? "text-cream" : "text-stone-300"}`}>
                  {item.name}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      {allDone && (
        <p className="mt-3 text-sm font-semibold text-gold">
          All warmup exercises complete — hit Next when you&apos;re ready.
        </p>
      )}
    </div>
  );
}

function ConditioningCard({
  conditioning,
  unlocked,
}: {
  conditioning: ConditioningData;
  unlocked: boolean;
}) {
  return (
    <div>
      <div className="flex items-center gap-2">
        <Timer className="h-4 w-4 text-gold" />
        <h3 className="font-display text-lg tracking-wide text-cream">CONDITIONING</h3>
      </div>
      <p className="mt-1 text-sm font-medium text-gold">{conditioning.format}</p>
      <p className="text-sm text-stone-400">
        {[
          conditioning.timeCapMinutes && `${conditioning.timeCapMinutes} min cap`,
          conditioning.rounds && `${conditioning.rounds} rounds`,
          conditioning.restSeconds && `${conditioning.restSeconds}s rest`,
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>
      <ul className="mt-2 flex flex-col gap-1 text-sm text-stone-300">
        {conditioning.movements.map((m) => (
          <li key={m.id}>
            {m.name}
            {m.repsOrDistance ? ` — ${m.repsOrDistance}` : ""}
          </li>
        ))}
      </ul>
      {conditioning.notes && <p className="mt-2 text-sm text-stone-500">{conditioning.notes}</p>}
      {unlocked && (
        <ConditioningLogger
          conditioningBlockId={conditioning.id}
          existingResult={conditioning.existingResult ?? undefined}
        />
      )}
    </div>
  );
}

function IntroCard({
  title,
  notes,
  warmupItems,
  weightsExercises,
  conditioning,
  onStart,
}: {
  title: string;
  notes: string | null;
  warmupItems: WarmupItem[];
  weightsExercises: WeightsExerciseData[];
  conditioning: ConditioningData | null;
  onStart: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-5 py-4 text-center">
      <div>
        <h2 className="font-display text-4xl tracking-wide text-cream">{title.toUpperCase()}</h2>
        {notes && <p className="mt-2 max-w-sm text-sm text-stone-400">{notes}</p>}
      </div>

      <div className="w-full max-w-sm text-left">
        <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-stone-500">
          Today&apos;s overview
        </p>
        <ul className="flex flex-col gap-2 rounded-xl border border-stone-800 bg-black p-4">
          {warmupItems.length > 0 && (
            <li className="flex items-center gap-2 text-sm text-stone-300">
              <Flag className="h-4 w-4 shrink-0 text-gold" />
              Warmup — {warmupItems.length} item{warmupItems.length === 1 ? "" : "s"}
            </li>
          )}
          {weightsExercises.map((ex) => (
            <li key={ex.id} className="flex items-center gap-2 text-sm text-stone-300">
              <Dumbbell className="h-4 w-4 shrink-0 text-gold" />
              {ex.displayName} — {ex.targetSets} × {ex.targetReps}
            </li>
          ))}
          {conditioning && (
            <li className="flex items-center gap-2 text-sm text-stone-300">
              <Timer className="h-4 w-4 shrink-0 text-gold" />
              Conditioning — {conditioning.format}
            </li>
          )}
        </ul>
      </div>

      <button
        type="button"
        onClick={onStart}
        className="rounded-full bg-gold px-8 py-3 text-base font-semibold text-black transition hover:brightness-110"
      >
        Start Workout
      </button>
    </div>
  );
}

export default function WorkoutFlow({
  title,
  notes,
  warmupItems,
  weightsExercises,
  conditioning,
  unlocked,
}: {
  title: string;
  notes: string | null;
  warmupItems: WarmupItem[];
  weightsExercises: WeightsExerciseData[];
  conditioning: ConditioningData | null;
  unlocked: boolean;
}) {
  const [mode, setMode] = useState<"list" | "play">("list");
  const [stepIndex, setStepIndex] = useState(0);

  const steps: Step[] = [
    { type: "intro" },
    ...(warmupItems.length > 0 ? [{ type: "warmup" as const }] : []),
    ...weightsExercises.map((_, index) => ({ type: "weights" as const, index })),
    ...(conditioning ? [{ type: "conditioning" as const }] : []),
  ];

  const modeToggle = (
    <div className="flex rounded-full border border-stone-700 p-0.5">
      <button type="button" onClick={() => setMode("list")} className={modeButton(mode === "list")}>
        <List className="h-3.5 w-3.5" />
        List
      </button>
      <button
        type="button"
        onClick={() => {
          setMode("play");
          setStepIndex(0);
        }}
        className={modeButton(mode === "play")}
      >
        <Play className="h-3.5 w-3.5" />
        Start Workout
      </button>
    </div>
  );

  if (mode === "list") {
    return (
      <div className="flex flex-col gap-5">
        <div className="flex justify-end">{modeToggle}</div>

        {warmupItems.length > 0 && (
          <div className="rounded-2xl border border-stone-800 bg-stone-900 p-5">
            <WarmupCard items={warmupItems} />
          </div>
        )}

        {weightsExercises.length > 0 && (
          <div className="rounded-2xl border border-stone-800 bg-stone-900 p-5">
            <div className="flex items-center gap-2">
              <Dumbbell className="h-4 w-4 text-gold" />
              <h2 className="font-display text-lg tracking-wide text-cream">WEIGHTS</h2>
            </div>
            <div className="mt-3 flex flex-col gap-5">
              {weightsExercises.map((exercise) => (
                <div key={exercise.id} className="border-t border-stone-800 pt-4 first:border-t-0 first:pt-0">
                  <ExerciseCard exercise={exercise} unlocked={unlocked} />
                </div>
              ))}
            </div>
          </div>
        )}

        {conditioning && (
          <div className="rounded-2xl border border-stone-800 bg-stone-900 p-5">
            <ConditioningCard conditioning={conditioning} unlocked={unlocked} />
          </div>
        )}
      </div>
    );
  }

  const step = steps[Math.min(stepIndex, steps.length - 1)] ?? steps[0];
  const isIntro = step.type === "intro";

  return (
    <div className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-black">
      <div className="relative overflow-hidden border-b border-stone-800 bg-gradient-to-br from-stone-900 via-black to-black px-5 pb-4 pt-5">
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "repeating-linear-gradient(115deg, var(--gold) 0px, var(--gold) 1px, transparent 1px, transparent 60px)",
          }}
        />
        {!isIntro && (
          <div className="relative h-1 w-full overflow-hidden rounded-full bg-stone-800">
            <div
              className="h-full rounded-full bg-gold transition-all"
              style={{ width: `${(stepIndex / (steps.length - 1)) * 100}%` }}
            />
          </div>
        )}
        <div className={`relative flex items-center justify-between ${isIntro ? "" : "mt-3"}`}>
          <span className="text-xs font-semibold uppercase tracking-widest text-stone-500">
            {isIntro ? "Overview" : `Step ${stepIndex} of ${steps.length - 1}`}
          </span>
          <button
            type="button"
            onClick={() => setMode("list")}
            className="flex items-center gap-1 rounded-full border border-stone-700 p-1.5 text-stone-400 transition hover:border-gold hover:text-gold"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 p-5">
        {step.type === "intro" && (
          <IntroCard
            title={title}
            notes={notes}
            warmupItems={warmupItems}
            weightsExercises={weightsExercises}
            conditioning={conditioning}
            onStart={() => setStepIndex(Math.min(1, steps.length - 1))}
          />
        )}
        {step.type === "warmup" && <WarmupCard items={warmupItems} />}
        {step.type === "weights" && (
          <ExercisePlayer exercise={weightsExercises[step.index]} unlocked={unlocked} />
        )}
        {step.type === "conditioning" && conditioning && (
          <ConditioningCard conditioning={conditioning} unlocked={unlocked} />
        )}
      </div>

      {!isIntro && (
        <div className="flex items-center justify-between border-t border-stone-800 bg-stone-950 px-5 py-3">
          <button
            type="button"
            onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
            className="flex items-center gap-1 text-sm font-medium text-stone-400 transition hover:text-gold"
          >
            <ChevronLeft className="h-4 w-4" />
            Prev
          </button>
          <button
            type="button"
            onClick={() => setStepIndex((i) => Math.min(steps.length - 1, i + 1))}
            disabled={stepIndex === steps.length - 1}
            className="flex items-center gap-1 text-sm font-medium text-stone-400 transition hover:text-gold disabled:opacity-30"
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
