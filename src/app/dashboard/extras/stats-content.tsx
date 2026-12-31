import { Flame, Trophy, TrendingUp, Dumbbell, Timer, Gauge, Route } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getToday } from "@/lib/today";
import { addDays, formatDate, startOfWeek } from "@/lib/dates";

function formatSplit(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

type SetLogRow = {
  reps_completed: number | null;
  weight_used: number | null;
  workout_exercises: {
    name: string;
    section: string;
    workouts: { workout_date: string };
    substitute: { name: string } | null;
  };
};

type ConditioningLogRow = {
  result: string;
  conditioning_blocks: {
    format: string;
    workouts: { title: string; workout_date: string };
  };
};

function volumeOf(rows: SetLogRow[]) {
  return rows.reduce((sum, l) => sum + (l.reps_completed ?? 0) * (l.weight_used ?? 0), 0);
}

export default async function StatsContent({ userId }: { userId: string }) {
  const supabase = await createClient();

  const today = await getToday();
  const weekStart = startOfWeek(today);
  const monthStart = `${today.slice(0, 7)}-01`;
  const yearStart = `${today.slice(0, 4)}-01-01`;

  const { data: logs } = await supabase
    .from("set_logs")
    .select(
      "reps_completed, weight_used, workout_exercises!inner(name, section, workouts!inner(workout_date), substitute:exercises!workout_exercises_substituted_exercise_id_fkey(name))"
    )
    .eq("athlete_id", userId)
    .overrideTypes<SetLogRow[], { merge: false }>();

  const weightsLogs = (logs ?? []).filter(
    (l) => l.workout_exercises.section === "weights"
  );

  const byMinDate = (minDate: string) =>
    weightsLogs.filter((l) => l.workout_exercises.workouts.workout_date >= minDate);

  const stats = [
    { icon: TrendingUp, label: "This week", value: volumeOf(byMinDate(weekStart)) },
    { icon: TrendingUp, label: "This month", value: volumeOf(byMinDate(monthStart)) },
    { icon: TrendingUp, label: "This year", value: volumeOf(byMinDate(yearStart)) },
    { icon: Dumbbell, label: "All-time", value: volumeOf(weightsLogs) },
  ];

  const prByExercise = new Map<string, { weight: number; reps: number; date: string }>();
  for (const l of weightsLogs) {
    const weight = l.weight_used ?? 0;
    if (weight <= 0) continue;
    const name = l.workout_exercises.substitute?.name ?? l.workout_exercises.name;
    const existing = prByExercise.get(name);
    if (!existing || weight > existing.weight) {
      prByExercise.set(name, {
        weight,
        reps: l.reps_completed ?? 0,
        date: l.workout_exercises.workouts.workout_date,
      });
    }
  }
  const prs = Array.from(prByExercise.entries())
    .map(([name, pr]) => ({ name, ...pr }))
    .sort((a, b) => b.weight - a.weight);

  const weeklyVolumes = Array.from({ length: 8 }, (_, i) => {
    const wkStart = addDays(weekStart, -7 * (7 - i));
    const wkEnd = addDays(wkStart, 7);
    const volume = volumeOf(
      weightsLogs.filter(
        (l) =>
          l.workout_exercises.workouts.workout_date >= wkStart &&
          l.workout_exercises.workouts.workout_date < wkEnd
      )
    );
    return { weekStart: wkStart, volume };
  });
  const maxWeeklyVolume = Math.max(1, ...weeklyVolumes.map((w) => w.volume));

  const { data: conditioningLogs } = await supabase
    .from("conditioning_logs")
    .select(
      "result, conditioning_blocks!inner(format, workouts!inner(title, workout_date))"
    )
    .eq("athlete_id", userId)
    .order("logged_at", { ascending: false })
    .limit(10)
    .overrideTypes<ConditioningLogRow[], { merge: false }>();

  const activeDates = new Set<string>([
    ...weightsLogs.map((l) => l.workout_exercises.workouts.workout_date),
    ...(conditioningLogs ?? []).map((c) => c.conditioning_blocks.workouts.workout_date),
  ]);
  let streak = 0;
  let cursor = today;
  while (activeDates.has(cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }

  const { data: runs } = await supabase
    .from("runs")
    .select("distance_miles, fastest_mile_seconds, fastest_5k_seconds, fastest_10k_seconds")
    .eq("athlete_id", userId);

  const totalMiles = (runs ?? []).reduce((sum, r) => sum + (r.distance_miles ?? 0), 0);
  const bestOf = (values: (number | null)[]) => {
    const real = values.filter((v): v is number => v !== null);
    return real.length ? Math.min(...real) : null;
  };
  const fastestMile = bestOf((runs ?? []).map((r) => r.fastest_mile_seconds));
  const fastest5k = bestOf((runs ?? []).map((r) => r.fastest_5k_seconds));
  const fastest10k = bestOf((runs ?? []).map((r) => r.fastest_10k_seconds));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-4xl tracking-wide text-cream">YOUR STATS</h1>
        <p className="text-stone-400">Weight lifted, personal records, and recent conditioning.</p>
      </div>

      {streak > 0 && (
        <div className="flex items-center gap-3 rounded-2xl border border-gold/30 bg-gold/5 p-4">
          <Flame className="h-6 w-6 text-gold" />
          <p className="text-cream">
            <span className="font-display text-2xl text-gold">{streak}</span>{" "}
            day{streak === 1 ? "" : "s"} in a row — keep it going.
          </p>
        </div>
      )}

      <h2 className="font-display text-2xl tracking-wide text-gold">LIFTING</h2>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {stats.map(({ icon: Icon, label, value }) => (
          <div
            key={label}
            className="rounded-2xl border border-stone-800 bg-gradient-to-br from-stone-900 to-black p-5"
          >
            <Icon className="h-5 w-5 text-gold" />
            <p className="font-display mt-2 text-3xl leading-none text-cream">
              {Math.round(value).toLocaleString()}
            </p>
            <p className="text-xs text-stone-500">{label} · lb lifted</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-stone-800 bg-stone-900 p-5">
        <h2 className="font-display text-xl tracking-wide text-cream">WEEKLY VOLUME</h2>
        <div className="mt-4 flex h-32 items-end gap-2">
          {weeklyVolumes.map((w) => (
            <div key={w.weekStart} className="flex flex-1 flex-col items-center gap-1">
              <div
                className="w-full rounded-t bg-gold/70"
                style={{ height: `${Math.max(4, (w.volume / maxWeeklyVolume) * 100)}%` }}
                title={`${Math.round(w.volume).toLocaleString()} lb`}
              />
              <span className="text-[10px] text-stone-500">
                {formatDate(w.weekStart, { month: "numeric", day: "numeric" })}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-stone-800 bg-stone-900 p-5">
        <div className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-gold" />
          <h2 className="font-display text-xl tracking-wide text-cream">PERSONAL RECORDS</h2>
        </div>
        {prs.length === 0 ? (
          <p className="mt-2 text-sm text-stone-400">Log some weights to start tracking PRs.</p>
        ) : (
          <ul className="mt-3 flex flex-col divide-y divide-stone-800">
            {prs.map((pr) => (
              <li key={pr.name} className="flex items-center justify-between py-2 text-sm">
                <span className="font-medium text-cream">{pr.name}</span>
                <span className="text-stone-400">
                  {pr.weight} lb × {pr.reps}{" "}
                  <span className="text-stone-600">
                    ({formatDate(pr.date, { month: "short", day: "numeric" })})
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <h2 className="font-display text-2xl tracking-wide text-gold">RUNNING</h2>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-stone-800 bg-gradient-to-br from-stone-900 to-black p-5">
          <Route className="h-5 w-5 text-gold" />
          <p className="font-display mt-2 text-3xl leading-none text-cream">
            {totalMiles.toFixed(1)}
          </p>
          <p className="text-xs text-stone-500">Miles ran · all-time</p>
        </div>
        <div className="rounded-2xl border border-stone-800 bg-gradient-to-br from-stone-900 to-black p-5">
          <Gauge className="h-5 w-5 text-gold" />
          <p className="font-display mt-2 text-3xl leading-none text-cream">
            {fastestMile ? formatSplit(fastestMile) : "—"}
          </p>
          <p className="text-xs text-stone-500">Fastest mile</p>
        </div>
        <div className="rounded-2xl border border-stone-800 bg-gradient-to-br from-stone-900 to-black p-5">
          <Gauge className="h-5 w-5 text-gold" />
          <p className="font-display mt-2 text-3xl leading-none text-cream">
            {fastest5k ? formatSplit(fastest5k) : "—"}
          </p>
          <p className="text-xs text-stone-500">Fastest 5K</p>
        </div>
        <div className="rounded-2xl border border-stone-800 bg-gradient-to-br from-stone-900 to-black p-5">
          <Gauge className="h-5 w-5 text-gold" />
          <p className="font-display mt-2 text-3xl leading-none text-cream">
            {fastest10k ? formatSplit(fastest10k) : "—"}
          </p>
          <p className="text-xs text-stone-500">Fastest 10K</p>
        </div>
      </div>

      <div className="rounded-2xl border border-stone-800 bg-stone-900 p-5">
        <div className="flex items-center gap-2">
          <Timer className="h-5 w-5 text-gold" />
          <h2 className="font-display text-xl tracking-wide text-cream">RECENT CONDITIONING</h2>
        </div>
        {(conditioningLogs ?? []).length === 0 ? (
          <p className="mt-2 text-sm text-stone-400">No conditioning results logged yet.</p>
        ) : (
          <ul className="mt-3 flex flex-col divide-y divide-stone-800">
            {(conditioningLogs ?? []).map((c, i) => (
              <li key={i} className="py-2 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <span className="font-medium text-cream">
                    {c.conditioning_blocks.workouts.title}{" "}
                    <span className="text-gold">{c.conditioning_blocks.format}</span>
                  </span>
                  <span className="shrink-0 text-stone-500">
                    {formatDate(c.conditioning_blocks.workouts.workout_date, {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </div>
                <p className="text-stone-400">{c.result}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
