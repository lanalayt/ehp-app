"use client";

import { Check, Pencil, Plus, X } from "lucide-react";
import { inputClass } from "./assign-to-select";
import ExerciseAutocomplete from "./exercise-autocomplete";

export type SetTarget = { reps: string; weight: string; percent: string };
export type WeightsRowState = {
  rowId: number;
  dbId: string;
  exerciseName: string;
  sets: SetTarget[];
  restSeconds: string;
  timed: boolean;
  locked: boolean;
};

export function newSetTarget(): SetTarget {
  return { reps: "", weight: "", percent: "" };
}

export function newWeightsRow(rowId: number): WeightsRowState {
  return {
    rowId,
    dbId: "",
    exerciseName: "",
    sets: [newSetTarget()],
    restSeconds: "",
    timed: false,
    locked: false,
  };
}

export function summarizeSet(set: SetTarget, timed: boolean) {
  const parts: string[] = [];
  if (set.reps) parts.push(`${set.reps}${timed ? "s" : " reps"}`);
  if (set.weight) parts.push(`@ ${set.weight}`);
  if (set.percent) parts.push(`(${set.percent}%)`);
  return parts.length > 0 ? parts.join(" ") : "—";
}

export default function WeightsRow({
  label,
  row,
  exercises,
  canRemove,
  onChange,
  onRemove,
}: {
  label: string;
  row: WeightsRowState;
  exercises: string[];
  canRemove: boolean;
  onChange: (next: WeightsRowState) => void;
  onRemove: () => void;
}) {
  function updateSet(index: number, patch: Partial<SetTarget>) {
    onChange({
      ...row,
      sets: row.sets.map((s, i) => (i === index ? { ...s, ...patch } : s)),
    });
  }

  function addSet() {
    onChange({ ...row, sets: [...row.sets, newSetTarget()] });
  }

  function removeSet(index: number) {
    onChange({ ...row, sets: row.sets.filter((_, i) => i !== index) });
  }

  const labelBadge = (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center self-start rounded-full bg-gold/15 text-xs font-semibold text-gold">
      {label}
    </span>
  );

  // Rendered once, regardless of lock state, so every row always submits
  // complete data — leaving a row unlocked must never drop its values.
  const commonHiddenFields = (
    <>
      <input type="hidden" name="weightsId" value={row.dbId} />
      <input type="hidden" name="weightsLabel" value={label} />
      <input type="hidden" name="weightsRest" value={row.restSeconds} />
      <input type="hidden" name="weightsTimed" value={row.timed ? "true" : "false"} />
      <input type="hidden" name="weightsSetTargets" value={JSON.stringify(row.sets)} />
    </>
  );

  if (row.locked) {
    return (
      <div className="flex items-start gap-3 rounded-lg border border-stone-800 bg-black/40 p-3">
        {labelBadge}
        {commonHiddenFields}
        <input type="hidden" name="weightsExercise" value={row.exerciseName} />
        <div className="min-w-0 flex-1">
          <p className="font-medium text-cream">{row.exerciseName || "(untitled exercise)"}</p>
          <ul className="mt-1 flex flex-col gap-0.5 text-sm text-stone-400">
            {row.sets.map((s, i) => (
              <li key={i}>
                Set {i + 1}: {summarizeSet(s, row.timed)}
              </li>
            ))}
          </ul>
          {row.restSeconds && (
            <p className="mt-1 text-xs text-stone-500">Rest {row.restSeconds}s between sets</p>
          )}
        </div>
        <div className="flex shrink-0 flex-col gap-1.5">
          <button
            type="button"
            onClick={() => onChange({ ...row, locked: false })}
            aria-label="Edit exercise"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-stone-700 text-stone-400 transition hover:border-gold hover:text-gold"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          {canRemove && (
            <button
              type="button"
              onClick={onRemove}
              aria-label="Remove exercise"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-stone-700 text-stone-500 transition hover:border-red-400 hover:text-red-400"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-stone-800 p-3">
      <div className="flex items-start gap-3">
        {labelBadge}
        {commonHiddenFields}
        <div className="w-full flex-1">
          <ExerciseAutocomplete
            name="weightsExercise"
            placeholder="Exercise (e.g. Back Squat)"
            exercises={exercises}
            defaultValue={row.exerciseName}
            onValueChange={(v) => onChange({ ...row, exerciseName: v })}
            className="w-full"
          />
        </div>
        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            aria-label="Remove exercise"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-stone-700 text-stone-500 transition hover:border-red-400 hover:text-red-400"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="ml-11 flex flex-col gap-1.5">
        {row.sets.map((set, i) => (
          <div
            key={i}
            className="flex items-start gap-2 rounded-md border border-stone-800 p-1.5"
          >
            <span className="mt-2 w-9 shrink-0 text-xs font-semibold text-stone-400">
              Set {i + 1}
            </span>
            <div className="grid flex-1 grid-cols-2 gap-1.5 sm:flex sm:flex-wrap">
              <label className="flex flex-col gap-0.5 text-xs font-medium text-stone-400">
                {row.timed ? "Time (sec)" : "Reps"}
                <input
                  type="text"
                  value={set.reps}
                  onChange={(e) => updateSet(i, { reps: e.target.value })}
                  className={`${inputClass} w-full py-1.5 text-base sm:w-24`}
                />
              </label>
              <label className="flex flex-col gap-0.5 text-xs font-medium text-stone-400">
                Weight
                <input
                  type="text"
                  value={set.weight}
                  onChange={(e) => updateSet(i, { weight: e.target.value })}
                  className={`${inputClass} w-full py-1.5 text-base sm:w-24`}
                />
              </label>
              <label
                title="Optional — recommends a weight from the athlete's estimated max for this lift"
                className="col-span-2 flex flex-col gap-0.5 text-xs font-medium text-stone-400 sm:col-span-1"
              >
                % of max
                <input
                  type="number"
                  step="1"
                  value={set.percent}
                  onChange={(e) => updateSet(i, { percent: e.target.value })}
                  className={`${inputClass} w-full py-1.5 text-base sm:w-24`}
                />
              </label>
            </div>
            {row.sets.length > 1 && (
              <button
                type="button"
                onClick={() => removeSet(i)}
                aria-label="Remove set"
                className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-stone-700 text-stone-500 transition hover:border-red-400 hover:text-red-400"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ))}
        <button
          type="button"
          onClick={addSet}
          className="flex w-fit items-center gap-1 text-xs font-medium text-gold"
        >
          <Plus className="h-3.5 w-3.5" />
          Add set
        </button>

        <div className="flex flex-wrap items-end gap-2">
          <label
            title="Optional — runs a countdown timer between sets in the workout player"
            className="flex flex-col gap-1 text-xs font-medium text-stone-400"
          >
            Rest (sec)
            <input
              type="number"
              step="1"
              value={row.restSeconds}
              onChange={(e) => onChange({ ...row, restSeconds: e.target.value })}
              className={`${inputClass} w-28 py-2 text-base`}
            />
          </label>
          <label
            title="Check if this is a timed set (e.g. plank hold, farmer carry) — the athlete logs time instead of reps"
            className="flex h-[2.625rem] items-center gap-2 rounded-md border border-stone-700 px-3 text-sm font-medium text-stone-300"
          >
            <input
              type="checkbox"
              checked={row.timed}
              onChange={(e) => onChange({ ...row, timed: e.target.checked })}
              className="h-4 w-4 accent-gold"
            />
            Timed
          </label>
          <button
            type="button"
            onClick={() => row.exerciseName.trim() && onChange({ ...row, locked: true })}
            disabled={!row.exerciseName.trim()}
            className="ml-auto flex items-center gap-1.5 rounded-md bg-gold px-3 py-2 text-sm font-semibold text-black transition hover:brightness-110 disabled:opacity-40"
          >
            <Check className="h-4 w-4" />
            Lock exercise
          </button>
        </div>
      </div>
    </div>
  );
}
