"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { assignWorkout } from "./actions";
import AssignToSelect, { inputClass, type Athlete } from "./assign-to-select";
import WeightsRow, { newWeightsRow, type WeightsRowState } from "./weights-row";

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
  const [weightsGroups, setWeightsGroups] = useState<
    { groupId: number; rows: WeightsRowState[] }[]
  >([{ groupId: 0, rows: [newWeightsRow(0)] }]);
  const [movementRows, setMovementRows] = useState([0]);
  const [includeConditioning, setIncludeConditioning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const totalWeightsRows = weightsGroups.reduce((sum, g) => sum + g.rows.length, 0);

  function labelFor(groupIndex: number, rowIndex: number, groupSize: number) {
    const n = groupIndex + 1;
    return groupSize > 1 ? `${n}${String.fromCharCode(65 + rowIndex)}` : `${n}`;
  }

  function addExerciseGroup() {
    const groupId = Date.now();
    setWeightsGroups((groups) => [...groups, { groupId, rows: [newWeightsRow(groupId + 1)] }]);
  }

  function addSuperset(groupId: number) {
    setWeightsGroups((groups) =>
      groups.map((g) =>
        g.groupId === groupId ? { ...g, rows: [...g.rows, newWeightsRow(Date.now())] } : g
      )
    );
  }

  function updateWeightsRow(groupId: number, rowId: number, next: WeightsRowState) {
    setWeightsGroups((groups) =>
      groups.map((g) =>
        g.groupId === groupId
          ? { ...g, rows: g.rows.map((r) => (r.rowId === rowId ? next : r)) }
          : g
      )
    );
  }

  function removeWeightsRow(groupId: number, rowId: number) {
    setWeightsGroups((groups) =>
      groups
        .map((g) =>
          g.groupId === groupId ? { ...g, rows: g.rows.filter((r) => r.rowId !== rowId) } : g
        )
        .filter((g) => g.rows.length > 0)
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
        setWeightsGroups([{ groupId: 0, rows: [newWeightsRow(0)] }]);
        setMovementRows([0]);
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
            {group.rows.map((row, rowIndex) => (
              <WeightsRow
                key={row.rowId}
                label={labelFor(groupIndex, rowIndex, group.rows.length)}
                row={row}
                exercises={exercises}
                canRemove={totalWeightsRows > 1}
                onChange={(next) => updateWeightsRow(group.groupId, row.rowId, next)}
                onRemove={() => removeWeightsRow(group.groupId, row.rowId)}
              />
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
