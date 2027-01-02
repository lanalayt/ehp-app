"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { updateWorkout } from "./actions";
import { inputClass } from "./assign-to-select";
import ConditioningFields, { type ConditioningMovementDefault } from "./conditioning-fields";
import WeightsRow, { newWeightsRow, type WeightsRowState } from "./weights-row";

export type EditWarmupRow = { id: string; name: string; reps: string };
export type EditWeightsGroup = { groupId: number; rows: WeightsRowState[] };
export type EditConditioning = {
  blockId: string;
  name: string;
  format: string;
  timeCap: number | null;
  rounds: number | null;
  work: number | null;
  rest: number | null;
  notes: string;
  movements: ConditioningMovementDefault[];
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
  weightsGroups: initialWeightsGroups,
  conditioning,
  exercises,
}: {
  workoutId: string;
  title: string;
  workoutDate: string;
  notes: string;
  returnTab: string;
  warmup: EditWarmupRow[];
  weightsGroups: EditWeightsGroup[];
  conditioning: EditConditioning | null;
  exercises: string[];
}) {
  const [warmupRows, setWarmupRows] = useState(
    warmup.length > 0
      ? warmup.map((w) => ({ key: nextKey(), ...w }))
      : [{ key: nextKey(), id: "", name: "", reps: "" }]
  );
  const [weightsGroups, setWeightsGroups] = useState<EditWeightsGroup[]>(
    initialWeightsGroups.length > 0
      ? initialWeightsGroups
      : [{ groupId: nextKey(), rows: [newWeightsRow(nextKey())] }]
  );
  const [includeConditioning, setIncludeConditioning] = useState(Boolean(conditioning));
  const [submitting, setSubmitting] = useState(false);

  const totalWeightsRows = weightsGroups.reduce((sum, g) => sum + g.rows.length, 0);

  function labelFor(groupIndex: number, rowIndex: number, groupSize: number) {
    const n = groupIndex + 1;
    return groupSize > 1 ? `${n}${String.fromCharCode(65 + rowIndex)}` : `${n}`;
  }

  function addExerciseGroup() {
    setWeightsGroups((groups) => [
      ...groups,
      { groupId: nextKey(), rows: [newWeightsRow(nextKey())] },
    ]);
  }

  function addSuperset(groupId: number) {
    setWeightsGroups((groups) =>
      groups.map((g) =>
        g.groupId === groupId ? { ...g, rows: [...g.rows, newWeightsRow(nextKey())] } : g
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
          <div key={row.key} className="flex min-w-0 gap-2">
            <input type="hidden" name="warmupId" value={row.id} />
            <input
              type="text"
              name="warmupItem"
              placeholder="e.g. Row"
              autoComplete="off"
              defaultValue={row.name}
              className={`min-w-0 flex-1 ${inputClass}`}
            />
            <input
              type="text"
              name="warmupReps"
              placeholder="Reps / distance"
              autoComplete="off"
              defaultValue={row.reps}
              className={`w-24 min-w-0 sm:w-32 ${inputClass}`}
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
          onClick={() => setWarmupRows((r) => [...r, { key: nextKey(), id: "", name: "", reps: "" }])}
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
          <ConditioningFields
            exercises={exercises}
            defaultName={conditioning?.name ?? ""}
            defaultFormatLabel={conditioning?.format ?? ""}
            defaultValues={{
              timeCap: conditioning?.timeCap != null ? String(conditioning.timeCap) : "",
              rounds: conditioning?.rounds != null ? String(conditioning.rounds) : "",
              work: conditioning?.work != null ? String(conditioning.work) : "",
              interval: conditioning?.rest != null ? String(conditioning.rest) : "",
            }}
            defaultMovements={conditioning?.movements}
            defaultNotes={conditioning?.notes ?? ""}
          />
        </div>
      )}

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
