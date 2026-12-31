"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, Search } from "lucide-react";
import { formatDate } from "@/lib/dates";

type Row = { id: string; title: string; workout_date: string };

export default function WorkoutSearch({ workouts, today }: { workouts: Row[]; today: string }) {
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const filtered = q ? workouts.filter((w) => w.title.toLowerCase().includes(q)) : workouts;

  return (
    <div className="flex flex-col gap-4">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search your workouts..."
          autoComplete="off"
          className="w-full rounded-full border border-stone-700 bg-black py-2.5 pl-10 pr-4 text-sm text-cream outline-none placeholder:text-stone-600 focus:border-gold"
        />
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-2xl border border-stone-800 bg-stone-900 p-6 text-center text-sm text-stone-400">
          {q ? "No workouts match that search." : "No workouts yet."}
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-stone-800 rounded-2xl border border-stone-800 bg-stone-900 px-5">
          {filtered.map((w) => (
            <li key={w.id}>
              <Link
                href={`/dashboard?date=${w.workout_date}`}
                className="group flex items-center gap-4 py-3 text-sm"
              >
                <span
                  className={`w-28 shrink-0 ${
                    w.workout_date === today ? "font-semibold text-gold" : "text-stone-400"
                  }`}
                >
                  {w.workout_date === today
                    ? "Today"
                    : formatDate(w.workout_date, { weekday: "short", month: "short", day: "numeric" })}
                </span>
                <span className="flex-1 font-medium text-cream group-hover:text-gold">
                  {w.title}
                </span>
                <ChevronRight className="h-4 w-4 text-stone-600" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
