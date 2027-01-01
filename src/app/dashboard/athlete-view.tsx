import Link from "next/link";
import { Flame, Dumbbell, Timer, Trophy } from "lucide-react";
import LatinCross from "./latin-cross";
import { createClient } from "@/lib/supabase/server";
import { getToday } from "@/lib/today";
import { isDate } from "@/lib/dates";
import { getWorkoutPlayerData } from "@/lib/workout-player-data";
import CircleTabs from "./circle-tabs";
import ConditioningView from "./conditioning-view";
import DayNav from "./day-nav";
import DevotionalFeed from "./devotional-feed";
import LeaderboardView from "./leaderboard-view";
import TrainingBlockCard from "./training-block-card";
import WorkoutDayCard from "./workout-day-card";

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
  const view =
    requestedView === "gospel" ||
    requestedView === "conditioning" ||
    requestedView === "leaderboard"
      ? requestedView
      : "workouts";

  const trainingCircles = (
    <CircleTabs
      active={view}
      size="sm"
      items={[
        { key: "gospel", label: "Daily Gospel", icon: LatinCross, href: "/dashboard?view=gospel" },
        { key: "workouts", label: "Lifting", icon: Dumbbell, href: "/dashboard?view=workouts" },
        {
          key: "conditioning",
          label: "Conditioning",
          icon: Timer,
          href: "/dashboard?view=conditioning",
        },
        {
          key: "leaderboard",
          label: "Leaderboard",
          icon: Trophy,
          href: "/dashboard?view=leaderboard",
        },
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

  if (view === "conditioning") {
    return (
      <div className="flex flex-col gap-5">
        {trainingCircles}
        <DayNav date={date} today={today} view="conditioning" />
        <ConditioningView userId={userId} date={date} />
      </div>
    );
  }

  if (view === "leaderboard") {
    return (
      <div className="flex flex-col gap-5">
        {trainingCircles}
        <DayNav date={date} today={today} view="leaderboard" />
        <LeaderboardView userId={userId} date={date} />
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

      <DayNav date={date} today={today} view="workouts" />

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
                displayLabel: ex.displayLabel,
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
                      name: conditioning.name,
                      format: conditioning.format,
                      timeCapMinutes: conditioning.timeCapMinutes,
                      rounds: conditioning.rounds,
                      workSeconds: conditioning.workSeconds,
                      restSeconds: conditioning.restSeconds,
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
