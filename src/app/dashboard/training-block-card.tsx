import { Fragment } from "react";
import { Calendar } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { addDays, formatDate, startOfWeek } from "@/lib/dates";
import { displayTrainingBlock } from "@/lib/promised-land-blocks";

type SetLogRow = { workout_exercises: { section: string; workouts: { workout_date: string } } };
type ConditioningLogRow = { conditioning_blocks: { workouts: { workout_date: string } } };

const DAY_LABELS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

export default async function TrainingBlockCard({
  userId,
  today,
}: {
  userId: string;
  today: string;
}) {
  const block = displayTrainingBlock(today);
  if (!block) return null;
  const notStarted = today < block.start;

  const supabase = await createClient();

  const [{ data: setLogs }, { data: conditioningLogs }] = await Promise.all([
    supabase
      .from("set_logs")
      .select("workout_exercises!inner(section, workouts!inner(workout_date))")
      .eq("athlete_id", userId)
      .overrideTypes<SetLogRow[], { merge: false }>(),
    supabase
      .from("conditioning_logs")
      .select("conditioning_blocks!inner(workouts!inner(workout_date))")
      .eq("athlete_id", userId)
      .overrideTypes<ConditioningLogRow[], { merge: false }>(),
  ]);

  const inBlock = (date: string) => date >= block.start && date <= block.end;
  const activeDates = new Set<string>([
    ...(setLogs ?? [])
      .map((l) => l.workout_exercises.workouts.workout_date)
      .filter(inBlock),
    ...(conditioningLogs ?? [])
      .map((l) => l.conditioning_blocks.workouts.workout_date)
      .filter(inBlock),
  ]);

  const gridStart = startOfWeek(block.start);
  const weeks: string[][] = [];
  let cursor = gridStart;
  while (cursor <= block.end) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(cursor, i)));
    cursor = addDays(cursor, 7);
  }

  return (
    <div className="rounded-2xl border border-stone-800 bg-stone-900 p-5">
      <div className="flex items-center gap-2">
        <Calendar className="h-4 w-4 text-gold" />
        <h2 className="font-display text-lg tracking-wide text-cream">{block.name.toUpperCase()}</h2>
      </div>
      <p className="text-sm text-stone-400">
        {formatDate(block.start, { month: "short", day: "numeric" })} –{" "}
        {formatDate(block.end, { month: "short", day: "numeric" })}
        {notStarted ? (
          <> · Starts {formatDate(block.start, { month: "long", day: "numeric" })}</>
        ) : (
          <>
            {" "}
            · <span className="font-semibold text-gold">{activeDates.size}</span> day
            {activeDates.size === 1 ? "" : "s"} worked out
          </>
        )}
      </p>

      <div className="mt-4 overflow-x-auto">
        <div className="grid min-w-[280px] grid-cols-[2rem_repeat(7,1fr)] gap-1.5">
          <span />
          {DAY_LABELS.map((d) => (
            <span key={d} className="text-center text-[10px] font-semibold uppercase text-stone-500">
              {d}
            </span>
          ))}
          {weeks.map((week, wi) => (
            <Fragment key={`week-${wi}`}>
              <span className="flex items-center text-[10px] font-semibold uppercase text-stone-500">
                W{wi + 1}
              </span>
              {week.map((date) => {
                const inRange = date >= block.start && date <= block.end;
                const isFuture = date > today;
                const active = activeDates.has(date);
                return (
                  <span
                    key={date}
                    title={formatDate(date, { weekday: "short", month: "short", day: "numeric" })}
                    className={`aspect-square rounded-md ${
                      !inRange
                        ? "bg-transparent"
                        : active
                          ? "bg-gradient-to-br from-gold to-amber-700"
                          : isFuture
                            ? "bg-stone-900 ring-1 ring-inset ring-stone-800"
                            : "bg-stone-800"
                    }`}
                  />
                );
              })}
            </Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
