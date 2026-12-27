import Link from "next/link";
import { Flame, CalendarCheck, ChevronLeft, ChevronRight, Flag, Dumbbell, Timer, Play, Trophy, Repeat } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getToday } from "@/lib/today";
import { addDays, formatDate, isDate } from "@/lib/dates";
import { getWorkoutPlayerData } from "@/lib/workout-player-data";
import { repeatWorkout } from "./actions";
import ExerciseCard from "./exercise-card";
import ConditioningLogger from "./conditioning-logger";
import TrainingBlockCard from "./training-block-card";

const dayLink =
  "flex items-center gap-1 rounded-md border border-stone-700 px-3 py-1.5 text-sm font-medium text-cream transition hover:border-gold hover:text-gold";

export default async function AthleteView({
  userId,
  date: requestedDate,
}: {
  userId: string;
  date: unknown;
}) {
  const supabase = await createClient();

  const today = await getToday();
  const date = isDate(requestedDate) ? requestedDate : today;
  const isFuture = date > today;

  // Row level security limits these to the athlete's program and own workouts.
  const [{ data: workouts }, { data: profile }] = await Promise.all([
    supabase
      .from("workouts")
      .select("id, title, workout_date, notes")
      .eq("workout_date", date)
      .order("created_at"),
    supabase.from("profiles").select("training_program").eq("id", userId).single(),
  ]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-2">
        <Link href={`/dashboard?date=${addDays(date, -1)}`} className={dayLink}>
          <ChevronLeft className="h-4 w-4" />
          {formatDate(addDays(date, -1), { weekday: "short" })}
        </Link>
        {date !== today && (
          <Link href="/dashboard" className="text-sm font-medium text-gold">
            Back to today
          </Link>
        )}
        <Link href={`/dashboard?date=${addDays(date, 1)}`} className={dayLink}>
          {formatDate(addDays(date, 1), { weekday: "short" })}
          <ChevronRight className="h-4 w-4" />
        </Link>
      </div>

      <TrainingBlockCard userId={userId} today={today} />

      {profile && !profile.training_program && (
        <p className="rounded-2xl border border-gold/40 bg-gold/10 p-4 text-sm text-cream">
          You haven&apos;t chosen a program yet.{" "}
          <Link href="/dashboard/settings" className="font-semibold text-gold underline">
            Choose one in settings
          </Link>
        </p>
      )}

      {(workouts ?? []).length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-stone-800 bg-stone-900 p-10 text-center">
          <Flame className="h-10 w-10 text-gold" />
          <p className="text-xs font-semibold uppercase tracking-wide text-gold">
            {formatDate(date, { weekday: "long", month: "long", day: "numeric" })}
          </p>
          <h1 className="font-display text-3xl tracking-wide text-cream">
            {isFuture ? "NOTHING SCHEDULED" : "REST DAY"}
          </h1>
          <p className="text-stone-400">
            {date === today
              ? "No workout scheduled for today. Recover up — you'll be back at it soon."
              : "No workout on this day."}
          </p>
        </div>
      )}

      {await Promise.all(
        (workouts ?? []).map(async (workout) => {
          const { warmupItems, weightsExercises, conditioning } = await getWorkoutPlayerData(
            supabase,
            userId,
            workout
          );

          const totalVolume = weightsExercises.reduce(
            (sum, ex) =>
              sum +
              ex.existingLogs.reduce((s, l) => s + (l.reps_completed ?? 0) * (l.weight_used ?? 0), 0),
            0
          );
          const totalSets = weightsExercises.reduce((sum, ex) => sum + ex.targetSets, 0);
          const loggedSets = weightsExercises.reduce((sum, ex) => sum + ex.existingLogs.length, 0);
          const hasSummary = totalVolume > 0 || loggedSets > 0 || Boolean(conditioning?.existingResult);

          return (
            <section key={workout.id} className="flex flex-col gap-5">
              <div className="rounded-2xl border border-stone-800 bg-gradient-to-br from-stone-900 to-black p-6">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gold">
                  <CalendarCheck className="h-4 w-4" />
                  {formatDate(date, { weekday: "long", month: "long", day: "numeric" })}
                </div>
                <h1 className="font-display mt-1 text-4xl tracking-wide text-cream">
                  {workout.title.toUpperCase()}
                </h1>
                {workout.notes && <p className="mt-2 text-sm text-stone-400">{workout.notes}</p>}
                {isFuture && (
                  <p className="mt-2 text-sm text-stone-400">
                    Scheduled for {formatDate(date, { weekday: "long", month: "long", day: "numeric" })}.
                    You can still start it now if you&apos;d like.
                  </p>
                )}
              </div>

              {hasSummary && (
                <div className="rounded-2xl border border-gold/30 bg-gold/5 p-5">
                  <div className="flex items-center gap-2">
                    <Trophy className="h-4 w-4 text-gold" />
                    <h2 className="font-display text-lg tracking-wide text-cream">WORKOUT SUMMARY</h2>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-x-8 gap-y-3">
                    {totalVolume > 0 && (
                      <div>
                        <p className="font-display text-2xl leading-none text-gold">
                          {Math.round(totalVolume).toLocaleString()}
                        </p>
                        <p className="mt-1 text-xs text-stone-500">lb moved</p>
                      </div>
                    )}
                    {totalSets > 0 && (
                      <div>
                        <p className="font-display text-2xl leading-none text-cream">
                          {loggedSets}/{totalSets}
                        </p>
                        <p className="mt-1 text-xs text-stone-500">sets logged</p>
                      </div>
                    )}
                    {conditioning?.existingResult && (
                      <div>
                        <p className="font-display text-2xl leading-none text-cream">
                          {conditioning.existingResult}
                        </p>
                        <p className="mt-1 text-xs text-stone-500">{conditioning.format}</p>
                      </div>
                    )}
                  </div>

                  <form action={repeatWorkout} className="mt-4">
                    <input type="hidden" name="workoutId" value={workout.id} />
                    <button
                      type="submit"
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-stone-700 px-4 py-2.5 text-sm font-semibold text-cream transition hover:border-gold hover:text-gold"
                    >
                      <Repeat className="h-4 w-4" />
                      Repeat Workout
                    </button>
                  </form>
                </div>
              )}

              <Link
                href={`/dashboard/play/${workout.id}`}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gold px-6 py-4 text-lg font-bold text-black shadow-[0_0_25px_rgba(201,159,92,0.4)] transition hover:brightness-110"
              >
                <Play className="h-5 w-5" fill="currentColor" />
                {hasSummary ? "Keep Going" : "Start Workout"}
              </Link>

              {warmupItems.length > 0 && (
                <div className="rounded-2xl border border-stone-800 bg-stone-900 p-5">
                  <div className="flex items-center gap-2">
                    <Flag className="h-4 w-4 text-gold" />
                    <h2 className="font-display text-lg tracking-wide text-cream">WARMUP</h2>
                  </div>
                  <ul className="mt-2 flex flex-col gap-1.5">
                    {warmupItems.map((item) => (
                      <li key={item.id} className="flex items-center gap-2 text-sm text-stone-300">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                        {item.name}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {weightsExercises.length > 0 && (
                <div className="rounded-2xl border border-stone-800 bg-stone-900 p-5">
                  <div className="flex items-center gap-2">
                    <Dumbbell className="h-4 w-4 text-gold" />
                    <h2 className="font-display text-lg tracking-wide text-cream">WEIGHTS</h2>
                  </div>
                  <div className="mt-3 flex flex-col gap-5">
                    {weightsExercises.map((exercise) => (
                      <div key={exercise.id} className="border-t border-stone-800 pt-4 first:border-t-0 first:pt-0">
                        <ExerciseCard exercise={exercise} unlocked />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {conditioning && (
                <div className="rounded-2xl border border-stone-800 bg-stone-900 p-5">
                  <div className="flex items-center gap-2">
                    <Timer className="h-4 w-4 text-gold" />
                    <h2 className="font-display text-lg tracking-wide text-cream">CONDITIONING</h2>
                  </div>
                  <p className="mt-1 text-sm font-medium text-gold">{conditioning.format}</p>
                  <p className="text-sm text-stone-400">
                    {[
                      conditioning.timeCapMinutes && `${conditioning.timeCapMinutes} min cap`,
                      conditioning.rounds && `${conditioning.rounds} rounds`,
                      conditioning.restSeconds && `${conditioning.restSeconds}s rest`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <ul className="mt-2 flex flex-col gap-1 text-sm text-stone-300">
                    {conditioning.movements.map((m) => (
                      <li key={m.id}>
                        {m.name}
                        {m.repsOrDistance ? ` — ${m.repsOrDistance}` : ""}
                      </li>
                    ))}
                  </ul>
                  {conditioning.notes && (
                    <p className="mt-2 text-sm text-stone-500">{conditioning.notes}</p>
                  )}
                  <ConditioningLogger
                    conditioningBlockId={conditioning.id}
                    existingResult={conditioning.existingResult ?? undefined}
                  />
                </div>
              )}
            </section>
          );
        })
      )}
    </div>
  );
}
