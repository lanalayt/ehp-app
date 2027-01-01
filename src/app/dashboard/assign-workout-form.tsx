"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { assignWorkout } from "./actions";
import AssignToSelect, { inputClass, type Athlete } from "./assign-to-select";
import ExerciseAutocomplete from "./exercise-autocomplete";

export default function AssignWorkoutForm({
  athletes,
  exercises,
  defaultAssignTo = "",
}: {
  athletes: Athlete[];
  exercises: string[];
  defaultAssignTo?: string;
}) {
  const [warmupRows, setWarmupRows] = useState([0]);
  const [weightsGroups, setWeightsGroups] = useState<{ groupId: number; rowIds: number[] }[]>([
    { groupId: 0, rowIds: [0] },
  ]);
  const [movementRows, setMovementRows] = useState([0]);
  const [timedRows, setTimedRows] = useState<Record<number, boolean>>({});
  const [includeConditioning, setIncludeConditioning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const totalWeightsRows = weightsGroups.reduce((sum, g) => sum + g.rowIds.length, 0);

  function labelFor(groupIndex: number, rowIndex: number, groupSize: number) {
    const n = groupIndex + 1;
    return groupSize > 1 ? `${n}${String.fromCharCode(65 + rowIndex)}` : `${n}`;
  }

  function addExerciseGroup() {
    const groupId = Date.now();
    setWeightsGroups((groups) => [...groups, { groupId, rowIds: [groupId + 1] }]);
  }

  function addSuperset(groupId: number) {
    setWeightsGroups((groups) =>
      groups.map((g) => (g.groupId === groupId ? { ...g, rowIds: [...g.rowIds, Date.now()] } : g))
    );
  }

  function removeWeightsRow(groupId: number, rowId: number) {
    setWeightsGroups((groups) =>
      groups
        .map((g) =>
          g.groupId === groupId ? { ...g, rowIds: g.rowIds.filter((id) => id !== rowId) } : g
        )
        .filter((g) => g.rowIds.length > 0)
    );
  }

  return (
    <form
      action={async (formData) => {
        setSubmitting(true);
        await assignWorkout(formData);
        setSubmitting(false);
        setDone(true);
        setWarmupRows([0]);
        setWeightsGroups([{ groupId: 0, rowIds: [0] }]);
        setMovementRows([0]);
        setTimedRows({});
        setIncludeConditioning(false);
      }}
      className="flex flex-col gap-3 rounded-2xl border border-stone-800 bg-stone-900 p-5"
    >
      <h2 className="font-display text-xl tracking-wide text-cream">ASSIGN A WORKOUT</h2>

      <AssignToSelect athletes={athletes} defaultValue={defaultAssignTo} />

      <input
        type="text"
        name="title"
        placeholder="Workout title (e.g. Leg Day)"
        required
        className={inputClass}
      />

      <input
        type="date"
        name="workoutDate"
        required
        defaultValue={new Date().toISOString().slice(0, 10)}
        className={inputClass}
      />

      <textarea
        name="notes"
        placeholder="Comments for the athlete (optional) — shown on the workout overview"
        rows={2}
        className={inputClass}
      />

      <div className="flex flex-col gap-2 border-t border-stone-800 pt-3">
        <p className="text-sm font-medium text-stone-300">Warmup</p>
        {warmupRows.map((rowId) => (
          <div key={rowId} className="flex gap-2">
            <input
              type="text"
              name="warmupItem"
              placeholder="e.g. 500m row"
              autoComplete="off"
              className={`flex-1 ${inputClass}`}
            />
            {warmupRows.length > 1 && (
              <button
                type="button"
                onClick={() => setWarmupRows((r) => r.filter((id) => id !== rowId))}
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
          onClick={() => setWarmupRows((r) => [...r, Date.now()])}
          className="flex w-fit items-center gap-1 text-sm font-medium text-gold"
        >
          <Plus className="h-4 w-4" />
          Add warmup item
        </button>
      </div>

      <div className="flex flex-col gap-3 border-t border-stone-800 pt-3">
        <p className="text-sm font-medium text-stone-300">Weights</p>
        {weightsGroups.map((group, groupIndex) => (
          <div key={group.groupId} className="flex flex-col gap-2">
            {group.rowIds.map((rowId, rowIndex) => (
              <div key={rowId} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center self-start rounded-full bg-gold/15 text-xs font-semibold text-gold">
                  {labelFor(groupIndex, rowIndex, group.rowIds.length)}
                </span>
                <input
                  type="hidden"
                  name="weightsLabel"
                  value={labelFor(groupIndex, rowIndex, group.rowIds.length)}
                />
                <div className="w-full sm:flex-1">
                  <ExerciseAutocomplete
                    name="weightsExercise"
                    placeholder="Exercise (e.g. Back Squat)"
                    exercises={exercises}
                    className="w-full"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-end">
                  <label className="flex flex-col gap-1 text-xs font-medium text-stone-400">
                    Sets
                    <input
                      type="number"
                      name="weightsSets"
                      defaultValue={3}
                      className={`${inputClass} py-2.5 text-base sm:w-20`}
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-medium text-stone-400">
                    {timedRows[rowId] ? "Time (sec)" : "Reps"}
                    <input
                      type="text"
                      name="weightsReps"
                      className={`${inputClass} py-2.5 text-base sm:w-24`}
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-medium text-stone-400">
                    Weight
                    <input
                      type="text"
                      name="weightsWeight"
                      className={`${inputClass} py-2.5 text-base sm:w-28`}
                    />
                  </label>
                  <label
                    title="Optional — recommends a weight from the athlete's estimated max for this lift"
                    className="flex flex-col gap-1 text-xs font-medium text-stone-400"
                  >
                    % of max
                    <input
                      type="number"
                      step="1"
                      name="weightsPercent"
                      className={`${inputClass} py-2.5 text-base sm:w-28`}
                    />
                  </label>
                  <label
                    title="Optional — runs a countdown timer between sets in the workout player"
                    className="flex flex-col gap-1 text-xs font-medium text-stone-400"
                  >
                    Rest (sec)
                    <input
                      type="number"
                      step="1"
                      name="weightsRest"
                      className={`${inputClass} py-2.5 text-base sm:w-28`}
                    />
                  </label>
                  <label
                    title="Check if this is a timed set (e.g. plank hold, farmer carry) — the athlete logs time instead of reps"
                    className="flex flex-col gap-1 text-xs font-medium text-stone-400"
                  >
                    Timed?
                    <span className="flex h-[3.125rem] items-center gap-2 rounded-md border border-stone-700 px-3 text-sm font-medium text-stone-300">
                      <input
                        type="hidden"
                        name="weightsTimed"
                        value={timedRows[rowId] ? "true" : "false"}
                      />
                      <input
                        type="checkbox"
                        checked={Boolean(timedRows[rowId])}
                        onChange={(e) =>
                          setTimedRows((t) => ({ ...t, [rowId]: e.target.checked }))
                        }
                        className="h-4 w-4 accent-gold"
                      />
                      Timed
                    </span>
                  </label>
                  {totalWeightsRows > 1 && (
                    <button
                      type="button"
                      onClick={() => removeWeightsRow(group.groupId, rowId)}
                      aria-label="Remove exercise"
                      className="col-span-2 flex items-center justify-center gap-1.5 rounded-md border border-stone-700 py-2 text-sm font-medium text-stone-500 transition hover:border-red-400 hover:text-red-400 sm:col-span-1 sm:h-[3.125rem] sm:w-10"
                    >
                      <X className="h-4 w-4" />
                      <span className="sm:hidden">Remove exercise</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() => addSuperset(group.groupId)}
              className="ml-10 flex w-fit items-center gap-1 text-xs font-medium text-stone-400 transition hover:text-gold"
            >
              <Plus className="h-3.5 w-3.5" />
              Add superset
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={addExerciseGroup}
          className="flex w-fit items-center gap-1 text-sm font-medium text-gold"
        >
          <Plus className="h-4 w-4" />
          Add exercise
        </button>
      </div>

      {!includeConditioning ? (
        <button
          type="button"
          onClick={() => setIncludeConditioning(true)}
          className="flex w-fit items-center gap-1 border-t border-stone-800 pt-3 text-sm font-medium text-gold"
        >
          <Plus className="h-4 w-4" />
          Include conditioning
        </button>
      ) : (
      <div className="flex flex-col gap-2 border-t border-stone-800 pt-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-stone-300">Conditioning</p>
          <button
            type="button"
            onClick={() => setIncludeConditioning(false)}
            aria-label="Remove conditioning"
            className="flex items-center gap-1 text-xs font-medium text-stone-500 transition hover:text-red-400"
          >
            <X className="h-3.5 w-3.5" />
            Remove
          </button>
        </div>
        <input
          type="text"
          name="conditioningFormat"
          placeholder="Format (e.g. AMRAP, For Time, EMOM)"
          className={inputClass}
        />
        <div className="flex gap-2">
          <input
            type="number"
            name="conditioningTimeCap"
            placeholder="Time cap (min)"
            className={`flex-1 ${inputClass}`}
          />
          <input
            type="number"
            name="conditioningRounds"
            placeholder="Rounds"
            className={`flex-1 ${inputClass}`}
          />
          <input
            type="number"
            name="conditioningRest"
            placeholder="Rest (sec)"
            className={`flex-1 ${inputClass}`}
          />
        </div>

        {movementRows.map((rowId) => (
          <div key={rowId} className="flex gap-2">
            <input
              type="text"
              name="conditioningMovement"
              placeholder="Movement (e.g. Burpees)"
              autoComplete="off"
              className={`flex-1 ${inputClass}`}
            />
            <input
              type="text"
              name="conditioningMovementReps"
              placeholder="Reps / distance"
              autoComplete="off"
              className={`w-32 ${inputClass}`}
            />
            {movementRows.length > 1 && (
              <button
                type="button"
                onClick={() => setMovementRows((r) => r.filter((id) => id !== rowId))}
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
          onClick={() => setMovementRows((r) => [...r, Date.now()])}
          className="flex w-fit items-center gap-1 text-sm font-medium text-gold"
        >
          <Plus className="h-4 w-4" />
          Add movement
        </button>

        <textarea
          name="conditioningNotes"
          placeholder="Notes (scaling, cap details, etc.)"
          rows={2}
          className={inputClass}
        />
      </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="mt-1 w-fit rounded-md bg-gold px-4 py-2 text-sm font-semibold text-black transition hover:brightness-110 disabled:opacity-50"
      >
        {submitting ? "Assigning..." : "Assign workout"}
      </button>
      {done && <span className="text-sm text-gold">Workout assigned.</span>}
    </form>
  );
}
