import { createClient } from "@/lib/supabase/server";
import { Dumbbell, Flame, CalendarCheck } from "lucide-react";
import SetLogger from "./set-logger";
import VideoUploader from "./video-uploader";

export default async function AthleteView({ userId }: { userId: string }) {
  const supabase = await createClient();

  const today = new Date().toISOString().slice(0, 10);

  const { data: workout } = await supabase
    .from("workouts")
    .select("id, title, workout_date, programs!inner(athlete_id)")
    .eq("programs.athlete_id", userId)
    .eq("workout_date", today)
    .maybeSingle();

  if (!workout) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-stone-800 bg-stone-900 p-10 text-center">
        <Flame className="h-10 w-10 text-gold" />
        <h1 className="font-display text-3xl tracking-wide text-cream">
          REST DAY
        </h1>
        <p className="text-stone-400">
          No workout scheduled for today. Recover up — you&apos;ll be back at
          it soon.
        </p>
      </div>
    );
  }

  const { data: exercises } = await supabase
    .from("workout_exercises")
    .select("id, name, target_sets, target_reps, target_weight, order_index")
    .eq("workout_id", workout.id)
    .order("order_index");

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

  const completedCount = (exercises ?? []).filter((ex) =>
    (logs ?? []).some((l) => l.workout_exercise_id === ex.id)
  ).length;
  const totalCount = (exercises ?? []).length;

  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-2xl border border-stone-800 bg-gradient-to-br from-stone-900 to-black p-6">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gold">
          <CalendarCheck className="h-4 w-4" />
          {new Date(workout.workout_date + "T00:00:00").toLocaleDateString(
            undefined,
            { weekday: "long", month: "long", day: "numeric" }
          )}
        </div>
        <h1 className="font-display mt-1 text-4xl tracking-wide text-cream">
          {workout.title.toUpperCase()}
        </h1>
        {totalCount > 0 && (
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

      {(exercises ?? []).map((exercise) => {
        const exerciseLogs = (logs ?? []).filter(
          (l) => l.workout_exercise_id === exercise.id
        );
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

            <SetLogger
              workoutExerciseId={exercise.id}
              targetSets={exercise.target_sets}
              existingLogs={exerciseLogs}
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
          </div>
        );
      })}
    </div>
  );
}
