import { Calendar } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { addDays, formatDate, startOfWeek } from "@/lib/dates";
import { displayTrainingBlock } from "@/lib/promised-land-blocks";

type SetLogRow = { workout_exercises: { section: string; workouts: { workout_date: string } } };
type ConditioningLogRow = { conditioning_blocks: { workouts: { workout_date: string } } };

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
    <div className="rounded-xl border border-stone-800 bg-stone-900 p-3">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <div className="flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5 shrink-0 text-gold" />
          <h2 className="text-xs font-semibold uppercase tracking-wide text-cream">
            {block.name}
          </h2>
          <span className="text-[11px] text-stone-500">
            {formatDate(block.start, { month: "short", day: "numeric" })}–
            {formatDate(block.end, { month: "short", day: "numeric" })}
          </span>
        </div>
        <p className="text-[11px] text-stone-500">
          {notStarted ? (
            <>Starts {formatDate(block.start, { month: "long", day: "numeric" })}</>
          ) : (
            <>
              <span className="font-semibold text-gold">{activeDates.size}</span> day
              {activeDates.size === 1 ? "" : "s"} worked out
            </>
          )}
        </p>
      </div>

      <div className="mt-2 flex gap-[3px] overflow-x-auto">
        {weeks.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-[3px]">
            {week.map((date) => {
              const inRange = date >= block.start && date <= block.end;
              const isFuture = date > today;
              const active = activeDates.has(date);
              return (
                <span
                  key={date}
                  title={formatDate(date, { weekday: "short", month: "short", day: "numeric" })}
                  className={`h-2 w-2 rounded-[2px] ${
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
          </div>
        ))}
      </div>
    </div>
  );
}
