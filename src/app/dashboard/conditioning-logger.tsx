"use client";

import { useState } from "react";
import { logConditioning } from "./actions";
import { inputClass } from "./assign-to-select";

export default function ConditioningLogger({
  conditioningBlockId,
  existingResult,
}: {
  conditioningBlockId: string;
  existingResult?: string;
}) {
  const [saved, setSaved] = useState(false);

  return (
    <form
      action={async (formData) => {
        setSaved(false);
        await logConditioning(formData);
        setSaved(true);
      }}
      className="mt-3 flex items-center gap-2"
    >
      <input type="hidden" name="conditioningBlockId" value={conditioningBlockId} />
      <input
        type="text"
        name="result"
        placeholder='Your result (e.g. "18:42" or "14 rounds + 5 reps")'
        defaultValue={existingResult ?? ""}
        className={`flex-1 ${inputClass}`}
      />
      <button
        type="submit"
        className="rounded-md bg-gold px-4 py-2 text-sm font-semibold text-black transition hover:brightness-110"
      >
        Save
      </button>
      {saved && <span className="text-sm text-gold">Saved</span>}
    </form>
  );
}
