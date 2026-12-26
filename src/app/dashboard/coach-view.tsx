import { createClient } from "@/lib/supabase/server";
import { Users, Dumbbell, Video as VideoIcon } from "lucide-react";
import AssignWorkoutForm from "./assign-workout-form";
import FeedbackForm from "./feedback-form";
import { trainingProgramName } from "@/lib/training-programs";

export default async function CoachView({ userId }: { userId: string }) {
  const supabase = await createClient();

  const { data: athletes } = await supabase
    .from("profiles")
    .select("id, full_name")
    .eq("role", "athlete");

  const athleteNameById = new Map(
    (athletes ?? []).map((a) => [a.id, a.full_name])
  );

  // Kept separate so the dashboard still works before training_program.sql has been run.
  const { data: choices } = await supabase
    .from("profiles")
    .select("id, training_program")
    .eq("role", "athlete");

  const choiceById = new Map(
    (choices ?? []).map((c) => [c.id, trainingProgramName(c.training_program)])
  );

  const athleteOptions = (athletes ?? []).map((a) => ({
    id: a.id as string,
    full_name: a.full_name as string | null,
    training_program: choiceById.get(a.id) ?? null,
  }));

  const { data: programs } = await supabase
    .from("programs")
    .select("id, athlete_id, name")
    .eq("coach_id", userId);

  const programIds = (programs ?? []).map((p) => p.id);

  const { data: workouts } = programIds.length
    ? await supabase
        .from("workouts")
        .select("id, title, workout_date, program_id")
        .in("program_id", programIds)
        .order("workout_date", { ascending: false })
    : { data: [] };

  const workoutIds = (workouts ?? []).map((w) => w.id);

  const { data: exercises } = workoutIds.length
    ? await supabase
        .from("workout_exercises")
        .select("id, name, workout_id")
        .in("workout_id", workoutIds)
    : { data: [] };

  const exerciseById = new Map((exercises ?? []).map((e) => [e.id, e]));
  const workoutById = new Map((workouts ?? []).map((w) => [w.id, w]));
  const programById = new Map((programs ?? []).map((p) => [p.id, p]));

  const exerciseIds = (exercises ?? []).map((e) => e.id);

  const { data: videos } = exerciseIds.length
    ? await supabase
        .from("lift_videos")
        .select("id, storage_path, coach_feedback, created_at, workout_exercise_id, athlete_id")
        .in("workout_exercise_id", exerciseIds)
        .order("created_at", { ascending: false })
    : { data: [] };

  const videosWithUrls = await Promise.all(
    (videos ?? []).map(async (v) => {
      const { data: signed } = await supabase.storage
        .from("lift-videos")
        .createSignedUrl(v.storage_path, 60 * 60);
      return { ...v, url: signed?.signedUrl ?? null };
    })
  );

  const pendingFeedbackCount = videosWithUrls.filter((v) => !v.coach_feedback).length;

  const stats = [
    { icon: Users, label: "Athletes", value: (athletes ?? []).length },
    { icon: Dumbbell, label: "Workouts assigned", value: (workouts ?? []).length },
    { icon: VideoIcon, label: "Videos awaiting feedback", value: pendingFeedbackCount },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map(({ icon: Icon, label, value }) => (
          <div
            key={label}
            className="flex items-center gap-4 rounded-2xl border border-stone-800 bg-stone-900 p-5"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gold/15">
              <Icon className="h-5 w-5 text-gold" />
            </div>
            <div>
              <p className="font-display text-3xl leading-none text-cream">{value}</p>
              <p className="text-xs text-stone-400">{label}</p>
            </div>
          </div>
        ))}
      </div>

      <AssignWorkoutForm athletes={athleteOptions} />

      <div className="rounded-2xl border border-stone-800 bg-stone-900 p-5">
        <h2 className="font-display text-xl tracking-wide text-cream">ASSIGNED WORKOUTS</h2>
        {(workouts ?? []).length === 0 && (
          <p className="mt-2 text-sm text-stone-400">
            Nothing assigned yet — use the form above.
          </p>
        )}
        <ul className="mt-3 flex flex-col divide-y divide-stone-800">
          {(workouts ?? []).map((w) => {
            const program = programById.get(w.program_id);
            return (
              <li key={w.id} className="flex items-center justify-between py-2 text-sm">
                <span>
                  <span className="font-medium text-cream">{w.title}</span>{" "}
                  <span className="text-stone-400">
                    — {program?.athlete_id
                      ? athleteNameById.get(program.athlete_id) || "athlete"
                      : program?.name}
                  </span>
                </span>
                <span className="text-stone-500">{w.workout_date}</span>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="rounded-2xl border border-stone-800 bg-stone-900 p-5">
        <h2 className="font-display text-xl tracking-wide text-cream">LIFT VIDEOS</h2>
        {videosWithUrls.length === 0 && (
          <p className="mt-2 text-sm text-stone-400">No videos uploaded yet.</p>
        )}
        <div className="mt-3 flex flex-col gap-5">
          {videosWithUrls.map((v) => {
            const exercise = exerciseById.get(v.workout_exercise_id);
            const workout = exercise ? workoutById.get(exercise.workout_id) : undefined;
            return (
              <div key={v.id} className="border-t border-stone-800 pt-4 first:border-t-0 first:pt-0">
                <p className="text-sm text-stone-300">
                  <span className="font-medium text-cream">
                    {athleteNameById.get(v.athlete_id) || "athlete"}
                  </span>{" "}
                  — {exercise?.name}
                  {workout ? ` (${workout.title})` : ""}
                </p>
                {v.url && (
                  <video controls className="mt-2 max-h-64 rounded-lg">
                    <source src={v.url} />
                  </video>
                )}
                <FeedbackForm videoId={v.id} existingFeedback={v.coach_feedback} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
