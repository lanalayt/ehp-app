"use client";

import { useState } from "react";
import { addConditioning } from "./actions";
import AssignToSelect, { inputClass, type Athlete } from "./assign-to-select";
import ConditioningFields from "./conditioning-fields";

export default function ConditioningForm({
  athletes,
  defaultAssignTo = "",
}: {
  athletes: Athlete[];
  defaultAssignTo?: string;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  return (
    <form
      action={async (formData) => {
        setSubmitting(true);
        await addConditioning(formData);
        setSubmitting(false);
        setDone(true);
      }}
      className="flex flex-col gap-3 rounded-2xl border border-stone-800 bg-stone-900 p-5"
    >
      <h2 className="font-display text-xl tracking-wide text-cream">ADD CONDITIONING</h2>

      <AssignToSelect athletes={athletes} defaultValue={defaultAssignTo} />

      <input
        type="text"
        name="title"
        placeholder="Title (e.g. Friday Burner, Helen)"
        className={inputClass}
      />

      <input
        type="date"
        name="workoutDate"
        required
        defaultValue={new Date().toISOString().slice(0, 10)}
        className={inputClass}
      />

      <ConditioningFields />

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
