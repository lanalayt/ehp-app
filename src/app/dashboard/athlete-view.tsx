import Link from "next/link";
import { Dumbbell, Flame, CalendarCheck, ChevronLeft, ChevronRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getToday } from "@/lib/today";
import { addDays, formatDate, isDate } from "@/lib/dates";
import SetLogger from "./set-logger";
import VideoUploader from "./video-uploader";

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
      .select("id, title, workout_date")
      .eq("workout_date", date)
      .order("created_at"),
    supabase.from("profiles").select("training_program").eq("id", userId).single(),
  ]);

  const workoutIds = (workouts ?? []).map((w) => w.id);

  const { data: exercises } = workoutIds.length
    ? await supabase
        .from("workout_exercises")
        .select("id, workout_id, name, target_sets, target_reps, target_weight, order_index")
        .in("workout_id", workoutIds)
        .order("order_index")
    : { data: [] };

  const exerciseIds = (exercises ?? []).map((e) => e.id);

  const { data: logs } = exerciseIds.length
    ? await supabase
        .from("set_logs")
        .select("workout_exercise_id, set_number, reps_completed, weight_used")
        .in("workout_exercise_id", exerciseIds)
        .eq("athlete_id", userId)
    : { data: [] };

  const { data: videos } = exerciseIds.length
    ? await supabase
        .from("lift_videos")
        .select("id, workout_exercise_id, coach_feedback, created_at")
        .in("workout_exercise_id", exerciseIds)
        .eq("athlete_id", userId)
        .order("created_at", { ascending: false })
    : { data: [] };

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

      {profile && !profile.training_program && (
        <p className="rounded-2xl border border-gold/40 bg-gold/10 p-4 text-sm text-cream">
          You haven&apos;t chosen a program yet.{" "}
          <Link href="/dashboard/settings" className="font-semibold text-gold underline">
            Choose one in settings
          </Link>
        </p>
      )}

      {workoutIds.length === 0 && (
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

      {(workouts ?? []).map((workout) => {
        const workoutExercises = (exercises ?? []).filter(
          (ex) => ex.workout_id === workout.id
        );
        const totalCount = workoutExercises.length;
        const completedCount = workoutExercises.filter((ex) =>
          (logs ?? []).some((l) => l.workout_exercise_id === ex.id)
        ).length;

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
              {isFuture && (
                <p className="mt-2 text-sm text-stone-400">
                  Coming up. You can log your sets on the day.
                </p>
              )}
              {!isFuture && totalCount > 0 && (
                <div className="mt-4">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-stone-800">
                    <div
                      className="h-full rounded-full bg-gold transition-all"
                      style={{
                        width: `${Math.round((completedCount / totalCount) * 100)}%`,
                      }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-stone-500">
                    {completedCount}/{totalCount} exercises logged
                  </p>
                </div>
              )}
            </div>

            {workoutExercises.map((exercise) => {
              const exerciseVideo = (videos ?? []).find(
                (v) => v.workout_exercise_id === exercise.id
              );

              return (
                <div
                  key={exercise.id}
                  className="rounded-2xl border border-stone-800 bg-stone-900 p-5"
                >
                  <div className="flex items-center gap-2">
                    <Dumbbell className="h-4 w-4 text-gold" />
                    <h2 className="font-semibold text-cream">{exercise.name}</h2>
                  </div>
                  <p className="mt-1 text-sm text-stone-400">
                    {exercise.target_sets} sets × {exercise.target_reps}
                    {exercise.target_weight ? ` @ ${exercise.target_weight}` : ""}
                  </p>

                  {!isFuture && (
                    <>
                      <SetLogger
                        workoutExerciseId={exercise.id}
                        targetSets={exercise.target_sets}
                        existingLogs={(logs ?? []).filter(
                          (l) => l.workout_exercise_id === exercise.id
                        )}
                      />

                      <div className="mt-4 border-t border-stone-800 pt-4">
                        <p className="text-sm font-medium text-stone-300">
                          Upload a lift video
                        </p>
                        <VideoUploader workoutExerciseId={exercise.id} />
                        {exerciseVideo && (
                          <p className="mt-2 text-sm text-stone-400">
                            Video uploaded.{" "}
                            {exerciseVideo.coach_feedback ? (
                              <span className="block text-cream">
                                Coach feedback: {exerciseVideo.coach_feedback}
                              </span>
                            ) : (
                              "Waiting on coach feedback."
                            )}
                          </p>
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}
