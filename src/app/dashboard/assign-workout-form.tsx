"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { TRAINING_PROGRAMS } from "@/lib/training-programs";
import { assignWorkout } from "./actions";

type Athlete = {
  id: string;
  full_name: string | null;
  training_program: string | null;
};

const inputClass =
  "rounded-md border border-stone-700 bg-black px-3 py-2 text-sm text-cream outline-none placeholder:text-stone-600 focus:border-gold";

export default function AssignWorkoutForm({ athletes }: { athletes: Athlete[] }) {
  const [rows, setRows] = useState([0]);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  return (
    <form
      action={async (formData) => {
        setSubmitting(true);
        await assignWorkout(formData);
        setSubmitting(false);
        setDone(true);
        setRows([0]);
      }}
      className="flex flex-col gap-3 rounded-2xl border border-stone-800 bg-stone-900 p-5"
    >
      <h2 className="font-display text-xl tracking-wide text-cream">ASSIGN A WORKOUT</h2>

      <select name="assignTo" aria-label="Assign to" required className={inputClass}>
        <option value="">Assign to...</option>
        <optgroup label="Whole program">
          {TRAINING_PROGRAMS.filter((p) => p.isGroup).map((p) => (
            <option key={p.id} value={`program:${p.id}`}>
              Everyone on {p.name}
            </option>
          ))}
        </optgroup>
        <optgroup label="One athlete">
          {athletes.map((a) => (
            <option key={a.id} value={a.id}>
              {a.full_name || a.id}
              {a.training_program ? ` (${a.training_program})` : ""}
            </option>
          ))}
        </optgroup>
      </select>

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

      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium text-stone-300">Exercises</p>
        {rows.map((rowId) => (
          <div key={rowId} className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              name="exerciseName"
              placeholder="Exercise (e.g. Back Squat)"
              className={`w-full sm:flex-1 ${inputClass}`}
            />
            <div className="flex gap-2">
              <input
                type="number"
                name="exerciseSets"
                placeholder="Sets"
                defaultValue={3}
                className={`w-full sm:w-16 ${inputClass}`}
              />
              <input
                type="text"
                name="exerciseReps"
                placeholder="Reps"
                className={`w-full sm:w-20 ${inputClass}`}
              />
              <input
                type="text"
                name="exerciseWeight"
                placeholder="Weight"
                className={`w-full sm:w-24 ${inputClass}`}
              />
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={() => setRows((r) => [...r, Date.now()])}
          className="flex w-fit items-center gap-1 text-sm font-medium text-gold"
        >
          <Plus className="h-4 w-4" />
          Add exercise
        </button>
      </div>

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
