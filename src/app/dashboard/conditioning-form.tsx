"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { addConditioning } from "./actions";
import AssignToSelect, { inputClass, type Athlete } from "./assign-to-select";

export default function ConditioningForm({
  athletes,
  defaultAssignTo = "",
}: {
  athletes: Athlete[];
  defaultAssignTo?: string;
}) {
  const [movementRows, setMovementRows] = useState([0]);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  return (
    <form
      action={async (formData) => {
        setSubmitting(true);
        await addConditioning(formData);
        setSubmitting(false);
        setDone(true);
        setMovementRows([0]);
      }}
      className="flex flex-col gap-3 rounded-2xl border border-stone-800 bg-stone-900 p-5"
    >
      <h2 className="font-display text-xl tracking-wide text-cream">ADD CONDITIONING</h2>

      <AssignToSelect athletes={athletes} defaultValue={defaultAssignTo} />

      <input
        type="date"
        name="workoutDate"
        required
        defaultValue={new Date().toISOString().slice(0, 10)}
        className={inputClass}
      />

      <input
        type="text"
        name="conditioningFormat"
        placeholder="Format (e.g. AMRAP, For Time, EMOM)"
        required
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

      <button
        type="submit"
        disabled={submitting}
        className="mt-1 w-fit rounded-md bg-gold px-4 py-2 text-sm font-semibold text-black transition hover:brightness-110 disabled:opacity-50"
      >
        {submitting ? "Assigning..." : "Assign conditioning"}
      </button>
      {done && <span className="text-sm text-gold">Conditioning assigned.</span>}
    </form>
  );
}
