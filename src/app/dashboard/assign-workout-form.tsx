"use client";

import { useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import { assignWorkout } from "./actions";
import AssignToSelect, { inputClass, type Athlete } from "./assign-to-select";
import ConditioningFields from "./conditioning-fields";
import WeightsRow, { newWeightsRow, type WeightsRowState } from "./weights-row";
import WorkoutPreview, { buildPreview, type PreviewData } from "./workout-preview";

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
  const [includeConditioning, setIncludeConditioning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [previewData, setPreviewData] = useState<PreviewData | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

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
      ref={formRef}
      action={async (formData) => {
        setSubmitting(true);
        await assignWorkout(formData);
        setSubmitting(false);
        setDone(true);
        setPreviewData(null);
        setWarmupRows([0]);
        setWeightsGroups([{ groupId: 0, rows: [newWeightsRow(0)] }]);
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
          <div key={rowId} className="flex min-w-0 gap-2">
            <input
              type="text"
              name="warmupItem"
              placeholder="e.g. Row"
              autoComplete="off"
              className={`min-w-0 flex-1 ${inputClass}`}
            />
            <input
              type="text"
              name="warmupReps"
              placeholder="Reps / distance"
              autoComplete="off"
              className={`w-24 min-w-0 sm:w-32 ${inputClass}`}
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
        <ConditioningFields exercises={exercises} />
      </div>
      )}

      <button
        type="button"
        onClick={() => formRef.current && setPreviewData(buildPreview(formRef.current))}
        className="mt-1 w-fit rounded-md bg-gold px-4 py-2 text-sm font-semibold text-black transition hover:brightness-110"
      >
        Preview workout
      </button>
      {done && <span className="text-sm text-gold">Workout assigned.</span>}

      {previewData && (
        <WorkoutPreview
          data={previewData}
          submitting={submitting}
          onEdit={() => setPreviewData(null)}
        />
      )}
    </form>
  );
}
