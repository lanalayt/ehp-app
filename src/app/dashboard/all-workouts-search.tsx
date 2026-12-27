"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { inputClass } from "./assign-to-select";

export type WorkoutRow = {
  id: string;
  title: string;
  date: string;
  assignee: string;
  format: string;
  movements: string[];
};

export default function AllWorkoutsSearch({ rows }: { rows: WorkoutRow[] }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  const filtered = q
    ? rows.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.assignee.toLowerCase().includes(q) ||
          r.format.toLowerCase().includes(q) ||
          r.movements.some((m) => m.toLowerCase().includes(q))
      )
    : rows;

  return (
    <div className="rounded-2xl border border-stone-800 bg-stone-900 p-5">
      <h2 className="font-display text-xl tracking-wide text-cream">ALL WORKOUTS</h2>
      <p className="text-sm text-stone-400">
        Every conditioning piece you&apos;ve assigned — search it to reuse or check what&apos;s gone out.
      </p>
      <div className="relative mt-3">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500" />
        <input
          type="text"
          placeholder="Search by movement, format, workout title, or athlete..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className={`w-full pl-9 ${inputClass}`}
        />
      </div>

      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-stone-400">
          No conditioning assigned yet. Add one on the Conditioning section of TRAIN, BUILT, or 1V1.
        </p>
      ) : filtered.length === 0 ? (
        <p className="mt-3 text-sm text-stone-400">No workouts match &quot;{query}&quot;.</p>
      ) : (
        <ul className="mt-3 flex max-h-96 flex-col divide-y divide-stone-800 overflow-y-auto">
          {filtered.map((r) => (
            <li key={r.id} className="py-3 text-sm">
              <div className="flex items-center justify-between gap-4">
                <span className="font-medium text-cream">
                  {r.title}
                  {r.format && <span className="ml-2 text-gold">{r.format}</span>}
                </span>
                <span className="shrink-0 text-stone-500">{r.date}</span>
              </div>
              <p className="text-stone-400">
                {r.assignee}
                {r.movements.length > 0 ? ` — ${r.movements.join(", ")}` : ""}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
