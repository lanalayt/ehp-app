import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getToday } from "@/lib/today";
import { formatDate } from "@/lib/dates";

type Row = { id: string; title: string; workout_date: string };

function WorkoutList({ rows, today }: { rows: Row[]; today: string }) {
  return (
    <ul className="mt-3 flex flex-col divide-y divide-stone-800">
      {rows.map((w) => (
        <li key={w.id}>
          <Link
            href={`/dashboard?date=${w.workout_date}`}
            className="group flex items-center gap-4 py-3 text-sm"
          >
            <span className={`w-28 shrink-0 ${w.workout_date === today ? "font-semibold text-gold" : "text-stone-400"}`}>
              {w.workout_date === today
                ? "Today"
                : formatDate(w.workout_date, { weekday: "short", month: "short", day: "numeric" })}
            </span>
            <span className="flex-1 font-medium text-cream group-hover:text-gold">{w.title}</span>
            <ChevronRight className="h-4 w-4 text-stone-600" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default async function SchedulePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const today = await getToday();

  // Row level security limits these to the athlete's program and own workouts.
  const [{ data: upcoming }, { data: past }] = await Promise.all([
    supabase
      .from("workouts")
      .select("id, title, workout_date")
      .gte("workout_date", today)
      .order("workout_date"),
    supabase
      .from("workouts")
      .select("id, title, workout_date")
      .lt("workout_date", today)
      .order("workout_date", { ascending: false }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-2xl border border-stone-800 bg-stone-900 p-5">
        <h1 className="font-display text-xl tracking-wide text-cream">COMING UP</h1>
        {(upcoming ?? []).length === 0 ? (
          <p className="mt-2 text-sm text-stone-400">
            Nothing scheduled yet. New workouts show up here as soon as your coach adds them.
          </p>
        ) : (
          <WorkoutList rows={upcoming ?? []} today={today} />
        )}
      </div>

      {(past ?? []).length > 0 && (
        <div className="rounded-2xl border border-stone-800 bg-stone-900 p-5">
          <h2 className="font-display text-xl tracking-wide text-cream">PAST WORKOUTS</h2>
          <WorkoutList rows={past ?? []} today={today} />
        </div>
      )}
    </div>
  );
}
