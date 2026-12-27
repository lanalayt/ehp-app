"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { updateWorkout } from "./actions";
import { inputClass } from "./assign-to-select";
import ExerciseAutocomplete from "./exercise-autocomplete";

export type EditWarmupRow = { id: string; name: string };
export type EditWeightsRow = {
  id: string;
  name: string;
  sets: number;
  reps: string;
  weight: string;
  percent: number | null;
  rest: number | null;
  isTimed: boolean;
};
export type EditMovementRow = { id: string; name: string; repsOrDistance: string };
export type EditConditioning = {
  blockId: string;
  format: string;
  timeCap: number | null;
  rounds: number | null;
  rest: number | null;
  notes: string;
  movements: EditMovementRow[];
};

let rowKey = 0;
function nextKey() {
  rowKey += 1;
  return rowKey;
}

export default function EditWorkoutForm({
  workoutId,
  title,
  workoutDate,
  notes,
  returnTab,
  warmup,
  weights,
  conditioning,
  exercises,
}: {
  workoutId: string;
  title: string;
  workoutDate: string;
  notes: string;
  returnTab: string;
  warmup: EditWarmupRow[];
  weights: EditWeightsRow[];
  conditioning: EditConditioning | null;
  exercises: string[];
}) {
  const [warmupRows, setWarmupRows] = useState(
    warmup.length > 0 ? warmup.map((w) => ({ key: nextKey(), ...w })) : [{ key: nextKey(), id: "", name: "" }]
  );
  const [weightsRows, setWeightsRows] = useState(
    weights.length > 0
      ? weights.map((w) => ({ key: nextKey(), ...w }))
      : [
          {
            key: nextKey(),
            id: "",
            name: "",
            sets: 3,
            reps: "",
            weight: "",
            percent: null,
            rest: null,
            isTimed: false,
          },
        ]
  );
  const [timedByKey, setTimedByKey] = useState<Record<number, boolean>>(
    Object.fromEntries(weightsRows.map((r) => [r.key, r.isTimed]))
  );
  const [movementRows, setMovementRows] = useState(
    (conditioning?.movements.length ?? 0) > 0
      ? conditioning!.movements.map((m) => ({ key: nextKey(), ...m }))
      : [{ key: nextKey(), id: "", name: "", repsOrDistance: "" }]
  );
  const [submitting, setSubmitting] = useState(false);

  return (
    <form
      action={async (formData) => {
        setSubmitting(true);
        await updateWorkout(formData);
      }}
      className="flex flex-col gap-3 rounded-2xl border border-stone-800 bg-stone-900 p-5"
    >
      <h2 className="font-display text-xl tracking-wide text-cream">EDIT WORKOUT</h2>

      <input type="hidden" name="workoutId" value={workoutId} />
      <input type="hidden" name="returnTab" value={returnTab} />
      <input type="hidden" name="conditioningBlockId" value={conditioning?.blockId ?? ""} />

      <input
        type="text"
        name="title"
        placeholder="Workout title (e.g. Leg Day)"
        required
        defaultValue={title}
        className={inputClass}
      />

      <input type="date" name="workoutDate" required defaultValue={workoutDate} className={inputClass} />

      <textarea
        name="notes"
        placeholder="Comments for the athlete (optional) — shown on the workout overview"
        rows={2}
        defaultValue={notes}
        className={inputClass}
      />

      <div className="flex flex-col gap-2 border-t border-stone-800 pt-3">
        <p className="text-sm font-medium text-stone-300">Warmup</p>
        {warmupRows.map((row) => (
          <div key={row.key} className="flex gap-2">
            <input type="hidden" name="warmupId" value={row.id} />
            <input
              type="text"
              name="warmupItem"
              placeholder="e.g. 500m row"
              autoComplete="off"
              defaultValue={row.name}
              className={`flex-1 ${inputClass}`}
            />
            {warmupRows.length > 1 && (
              <button
                type="button"
                onClick={() => setWarmupRows((r) => r.filter((x) => x.key !== row.key))}
                aria-label="Remove warmup item"
                className="shrink-0 rounded-md border border-stone-700 p-2 text-stone-500 transition hover:border-red-400 hover:text-red-400"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        ))}
        <button
          type="button"
          onClick={() => setWarmupRows((r) => [...r, { key: nextKey(), id: "", name: "" }])}
          className="flex w-fit items-center gap-1 text-sm font-medium text-gold"
        >
          <Plus className="h-4 w-4" />
          Add warmup item
        </button>
      </div>

      <div className="flex flex-col gap-2 border-t border-stone-800 pt-3">
        <p className="text-sm font-medium text-stone-300">Weights</p>
        {weightsRows.map((row) => (
          <div key={row.key} className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input type="hidden" name="weightsId" value={row.id} />
            <div className="w-full sm:flex-1">
              <ExerciseAutocomplete
                name="weightsExercise"
                placeholder="Exercise (e.g. Back Squat)"
                exercises={exercises}
                defaultValue={row.name}
                className="w-full"
              />
            </div>
            <div className="flex gap-2">
              <input
                type="number"
                name="weightsSets"
                placeholder="Sets"
                defaultValue={row.sets}
                className={`w-full sm:w-16 ${inputClass}`}
              />
              <input
                type="text"
                name="weightsReps"
                placeholder={timedByKey[row.key] ? "Time (sec)" : "Reps"}
                defaultValue={row.reps}
                className={`w-full sm:w-20 ${inputClass}`}
              />
              <input
                type="text"
                name="weightsWeight"
                placeholder="Weight"
                defaultValue={row.weight}
                className={`w-full sm:w-24 ${inputClass}`}
              />
              <input
                type="number"
                step="1"
                name="weightsPercent"
                placeholder="% of max"
                defaultValue={row.percent ?? ""}
                title="Optional — recommends a weight from the athlete's estimated max for this lift"
                className={`w-full sm:w-24 ${inputClass}`}
              />
              <input
                type="number"
                step="1"
                name="weightsRest"
                placeholder="Rest (sec)"
                defaultValue={row.rest ?? ""}
                title="Optional — runs a countdown timer between sets in the workout player"
                className={`w-full sm:w-24 ${inputClass}`}
              />
              <label
                title="Check if this is a timed set (e.g. plank hold, farmer carry) — the athlete logs time instead of reps"
                className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-stone-700 px-2 text-xs font-medium text-stone-300"
              >
                <input type="hidden" name="weightsTimed" value={timedByKey[row.key] ? "true" : "false"} />
                <input
                  type="checkbox"
                  checked={Boolean(timedByKey[row.key])}
                  onChange={(e) => setTimedByKey((t) => ({ ...t, [row.key]: e.target.checked }))}
                  className="accent-gold"
                />
                Timed
              </label>
              {weightsRows.length > 1 && (
                <button
                  type="button"
                  onClick={() => setWeightsRows((r) => r.filter((x) => x.key !== row.key))}
                  aria-label="Remove exercise"
                  className="shrink-0 rounded-md border border-stone-700 p-2 text-stone-500 transition hover:border-red-400 hover:text-red-400"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            setWeightsRows((r) => [
              ...r,
              {
                key: nextKey(),
                id: "",
                name: "",
                sets: 3,
                reps: "",
                weight: "",
                percent: null,
                rest: null,
                isTimed: false,
              },
            ])
          }
          className="flex w-fit items-center gap-1 text-sm font-medium text-gold"
        >
          <Plus className="h-4 w-4" />
          Add exercise
        </button>
      </div>

      <div className="flex flex-col gap-2 border-t border-stone-800 pt-3">
        <p className="text-sm font-medium text-stone-300">Conditioning</p>
        <input
          type="text"
          name="conditioningFormat"
          placeholder="Format (e.g. AMRAP, For Time, EMOM) — clear this to remove conditioning"
          defaultValue={conditioning?.format ?? ""}
          className={inputClass}
        />
        <div className="flex gap-2">
          <input
            type="number"
            name="conditioningTimeCap"
            placeholder="Time cap (min)"
            defaultValue={conditioning?.timeCap ?? ""}
            className={`flex-1 ${inputClass}`}
          />
          <input
            type="number"
            name="conditioningRounds"
            placeholder="Rounds"
            defaultValue={conditioning?.rounds ?? ""}
            className={`flex-1 ${inputClass}`}
          />
          <input
            type="number"
            name="conditioningRest"
            placeholder="Rest (sec)"
            defaultValue={conditioning?.rest ?? ""}
            className={`flex-1 ${inputClass}`}
          />
        </div>

        {movementRows.map((row) => (
          <div key={row.key} className="flex gap-2">
            <input type="hidden" name="movementId" value={row.id} />
            <input
              type="text"
              name="conditioningMovement"
              placeholder="Movement (e.g. Burpees)"
              autoComplete="off"
              defaultValue={row.name}
              className={`flex-1 ${inputClass}`}
            />
            <input
              type="text"
              name="conditioningMovementReps"
              placeholder="Reps / distance"
              autoComplete="off"
              defaultValue={row.repsOrDistance}
              className={`w-32 ${inputClass}`}
            />
            {movementRows.length > 1 && (
              <button
                type="button"
                onClick={() => setMovementRows((r) => r.filter((x) => x.key !== row.key))}
                aria-label="Remove movement"
                className="shrink-0 rounded-md border border-stone-700 p-2 text-stone-500 transition hover:border-red-400 hover:text-red-400"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            setMovementRows((r) => [...r, { key: nextKey(), id: "", name: "", repsOrDistance: "" }])
          }
          className="flex w-fit items-center gap-1 text-sm font-medium text-gold"
        >
          <Plus className="h-4 w-4" />
          Add movement
        </button>

        <textarea
          name="conditioningNotes"
          placeholder="Notes (scaling, cap details, etc.)"
          rows={2}
          defaultValue={conditioning?.notes ?? ""}
          className={inputClass}
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="mt-1 w-fit rounded-md bg-gold px-4 py-2 text-sm font-semibold text-black transition hover:brightness-110 disabled:opacity-50"
      >
        {submitting ? "Saving..." : "Save Changes"}
      </button>
    </form>
  );
}
