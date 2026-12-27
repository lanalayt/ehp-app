"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { deleteWorkout } from "./actions";

export default function DeleteWorkoutButton({
  workoutId,
  workoutTitle,
  className = "",
}: {
  workoutId: string;
  workoutTitle: string;
  className?: string;
}) {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (confirming) {
    return (
      <form
        action={async (formData) => {
          setDeleting(true);
          await deleteWorkout(formData);
        }}
        className="flex items-center gap-2"
      >
        <input type="hidden" name="workoutId" value={workoutId} />
        <span className="text-xs text-stone-400">Delete &quot;{workoutTitle}&quot; for everyone on it?</span>
        <button
          type="submit"
          disabled={deleting}
          className="rounded-md bg-red-900 px-2.5 py-1 text-xs font-semibold text-red-200 transition hover:bg-red-800 disabled:opacity-50"
        >
          {deleting ? "Deleting..." : "Yes, delete"}
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="text-xs text-stone-500 hover:text-cream"
        >
          Cancel
        </button>
      </form>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      aria-label={`Delete ${workoutTitle}`}
      className={`flex items-center gap-1.5 rounded-md border border-stone-700 px-2.5 py-1 text-xs font-medium text-stone-400 transition hover:border-red-500 hover:text-red-400 ${className}`}
    >
      <Trash2 className="h-3.5 w-3.5" />
      Delete
    </button>
  );
}
