import Link from "next/link";
import { Flame, ChevronLeft, ChevronRight, Dumbbell } from "lucide-react";
import LatinCross from "./latin-cross";
import { createClient } from "@/lib/supabase/server";
import { getToday } from "@/lib/today";
import { addDays, formatDate, isDate } from "@/lib/dates";
import { getWorkoutPlayerData } from "@/lib/workout-player-data";
import CircleTabs from "./circle-tabs";
import DevotionalFeed from "./devotional-feed";
import TrainingBlockCard from "./training-block-card";
import WorkoutDayCard from "./workout-day-card";

const dayLink =
  "flex items-center gap-1 rounded-md border border-stone-700 px-3 py-1.5 text-sm font-medium text-cream transition hover:border-gold hover:text-gold";

export default async function AthleteView({
  userId,
  date: requestedDate,
  view: requestedView,
}: {
  userId: string;
  date: unknown;
  view: unknown;
}) {
  const supabase = await createClient();

  const today = await getToday();
  const date = isDate(requestedDate) ? requestedDate : today;
  const isFuture = date > today;
  const view = requestedView === "gospel" ? "gospel" : "workouts";

  const trainingCircles = (
    <CircleTabs
      active={view}
      items={[
        { key: "workouts", label: "Workouts", icon: Dumbbell, href: "/dashboard?view=workouts" },
        { key: "gospel", label: "Daily Gospel", icon: LatinCross, href: "/dashboard?view=gospel" },
      ]}
    />
  );

  if (view === "gospel") {
    return (
      <div className="flex flex-col gap-5">
        {trainingCircles}
        <DevotionalFeed today={today} />
      </div>
    );
  }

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
      {trainingCircles}

      <div className="flex items-center justify-between gap-2">
        <Link href={`/dashboard?date=${addDays(date, -1)}`} className={dayLink}>
          <ChevronLeft className="h-4 w-4" />
          {formatDate(addDays(date, -1), { weekday: "short" })}
        </Link>
        <div className="flex flex-col items-center gap-0.5 text-center">
          <span className="text-sm font-semibold text-cream">
            {formatDate(date, { weekday: "long", month: "long", day: "numeric" })}
          </span>
          {date !== today && (
            <Link href="/dashboard" className="text-xs font-medium text-gold">
              Back to today
            </Link>
          )}
        </div>
        <Link href={`/dashboard?date=${addDays(date, 1)}`} className={dayLink}>
          {formatDate(addDays(date, 1), { weekday: "short" })}
          <ChevronRight className="h-4 w-4" />
        </Link>
      </div>

      {profile && !profile.training_program && (
        <p className="rounded-2xl border border-gold/40 bg-gold/10 p-4 text-sm text-cream">
          You haven&apos;t chosen a program yet.{" "}
          <Link href="/dashboard/profile" className="font-semibold text-gold underline">
            Choose one in settings
          </Link>
        </p>
      )}

      {(workouts ?? []).length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-stone-800 bg-stone-900 p-10 text-center">
          <Flame className="h-10 w-10 text-gold" />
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

          return (
            <WorkoutDayCard
              key={workout.id}
              workoutId={workout.id}
              title={workout.title}
              date={date}
              notes={workout.notes}
              isFuture={isFuture}
              totalVolume={totalVolume}
              totalSets={totalSets}
              loggedSets={loggedSets}
              warmupItems={warmupItems}
              weightsExercises={weightsExercises.map((ex) => ({
                id: ex.id,
                displayName: ex.displayName,
                targetSets: ex.targetSets,
                targetReps: ex.targetReps,
                targetWeight: ex.targetWeight,
                targetPercent: ex.targetPercent,
                isTimed: ex.isTimed,
              }))}
              conditioning={
                conditioning
                  ? {
                      format: conditioning.format,
                      timeCapMinutes: conditioning.timeCapMinutes,
                      rounds: conditioning.rounds,
                      restSeconds: conditioning.restSeconds,
                      notes: conditioning.notes,
                      existingResult: conditioning.existingResult,
                      movements: conditioning.movements,
                    }
                  : null
              }
            />
          );
        })
      )}

      <TrainingBlockCard userId={userId} today={today} />
    </div>
  );
}
