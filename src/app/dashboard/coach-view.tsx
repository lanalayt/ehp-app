import { createClient } from "@/lib/supabase/server";
import { Users, Dumbbell, Video as VideoIcon } from "lucide-react";
import AssignWorkoutForm from "./assign-workout-form";
import CoachingCodes from "./coaching-codes";
import FeedbackForm from "./feedback-form";
import UploadProgramForm from "./upload-program-form";
import { getToday } from "@/lib/today";
import { trainingProgramName } from "@/lib/training-programs";

type UpcomingWorkout = {
  id: string;
  title: string;
  workout_date: string;
  programs: { name: string; athlete_id: string | null };
};

type LiftVideo = {
  id: string;
  storage_path: string;
  coach_feedback: string | null;
  athlete_id: string;
  workout_exercises: { name: string; workouts: { title: string } };
};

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

  const today = await getToday();

  const { data: workouts } = await supabase
    .from("workouts")
    .select("id, title, workout_date, programs!inner(name, athlete_id, coach_id)")
    .eq("programs.coach_id", userId)
    .gte("workout_date", today)
    .order("workout_date")
    .limit(100)
    .overrideTypes<UpcomingWorkout[], { merge: false }>();

  const { count: workoutCount } = await supabase
    .from("workouts")
    .select("id, programs!inner(coach_id)", { count: "exact", head: true })
    .eq("programs.coach_id", userId);

  const { data: videos } = await supabase
    .from("lift_videos")
    .select(
      "id, storage_path, coach_feedback, created_at, athlete_id, workout_exercises!inner(name, workouts!inner(title, programs!inner(coach_id)))"
    )
    .eq("workout_exercises.workouts.programs.coach_id", userId)
    .order("created_at", { ascending: false })
    .overrideTypes<LiftVideo[], { merge: false }>();

  const { data: codes } = await supabase
    .from("coaching_codes")
    .select("code, used_by, used_at")
    .order("created_at", { ascending: false });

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
    { icon: Dumbbell, label: "Workouts assigned", value: workoutCount ?? 0 },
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

      <UploadProgramForm athletes={athleteOptions} />

      <AssignWorkoutForm athletes={athleteOptions} />

      <CoachingCodes
        codes={(codes ?? []).map((c) => ({
          code: c.code,
          used: c.used_at !== null,
          usedBy: athleteNameById.get(c.used_by) ?? null,
        }))}
      />

      <div className="rounded-2xl border border-stone-800 bg-stone-900 p-5">
        <h2 className="font-display text-xl tracking-wide text-cream">UPCOMING WORKOUTS</h2>
        {(workouts ?? []).length === 0 && (
          <p className="mt-2 text-sm text-stone-400">
            Nothing coming up. Upload a program or assign a workout above.
          </p>
        )}
        <ul className="mt-3 flex max-h-96 flex-col divide-y divide-stone-800 overflow-y-auto">
          {(workouts ?? []).map((w) => {
            const program = w.programs;
            return (
              <li key={w.id} className="flex items-center justify-between py-2 text-sm">
                <span>
                  <span className="font-medium text-cream">{w.title}</span>{" "}
                  <span className="text-stone-400">
                    — {program.athlete_id
                      ? athleteNameById.get(program.athlete_id) || "athlete"
                      : program.name}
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
            const exercise = v.workout_exercises;
            return (
              <div key={v.id} className="border-t border-stone-800 pt-4 first:border-t-0 first:pt-0">
                <p className="text-sm text-stone-300">
                  <span className="font-medium text-cream">
                    {athleteNameById.get(v.athlete_id) || "athlete"}
                  </span>{" "}
                  — {exercise.name} ({exercise.workouts.title})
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
