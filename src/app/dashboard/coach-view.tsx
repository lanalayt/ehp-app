import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Users, Dumbbell, Video as VideoIcon, Pencil } from "lucide-react";
import AssignWorkoutForm from "./assign-workout-form";
import DeleteWorkoutButton from "./delete-workout-button";
import AllWorkoutsSearch, { type WorkoutRow } from "./all-workouts-search";
import CoachingCodes from "./coaching-codes";
import DevotionalForm from "./devotional-form";
import { getAllExercises } from "@/lib/exercise-list";
import ExerciseLibrary, { type ExerciseRow } from "./exercise-library";
import FeedbackForm from "./feedback-form";
import UploadProgramForm from "./upload-program-form";
import { getToday } from "@/lib/today";
import { trainingProgramName } from "@/lib/training-programs";

type UpcomingWorkout = {
  id: string;
  title: string;
  workout_date: string;
  programs: { name: string; athlete_id: string | null; track: string | null };
};

type LiftVideo = {
  id: string;
  storage_path: string;
  coach_feedback: string | null;
  athlete_id: string;
  workout_exercises: { name: string; workouts: { title: string } };
};

export default async function CoachView({ tab = "train" }: { tab?: string }) {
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

  const { data: todaysDevotional } = await supabase
    .from("devotionals")
    .select("title, body")
    .eq("devotional_date", today)
    .maybeSingle();

  const { data: workouts } = await supabase
    .from("workouts")
    .select("id, title, workout_date, programs!inner(name, athlete_id, track)")
    .gte("workout_date", today)
    .order("workout_date")
    .limit(100)
    .overrideTypes<UpcomingWorkout[], { merge: false }>();

  const scopedWorkouts = (workouts ?? []).filter((w) =>
    tab === "one_on_one" ? w.programs.track === null : w.programs.track === tab
  );

  const { count: workoutCount } = await supabase
    .from("workouts")
    .select("id", { count: "exact", head: true });

  const { data: videos } = await supabase
    .from("lift_videos")
    .select(
      "id, storage_path, coach_feedback, created_at, athlete_id, workout_exercises!inner(name, workouts!inner(title))"
    )
    .order("created_at", { ascending: false })
    .overrideTypes<LiftVideo[], { merge: false }>();

  const { data: codes } = await supabase
    .from("coaching_codes")
    .select("code, used_by, used_at")
    .order("created_at", { ascending: false });

  const exerciseRows = await getAllExercises(supabase);

  const { data: substituteRows } = await supabase
    .from("exercise_substitutes")
    .select("exercise_id, substitute_id");

  // Kept separate so the library still loads if this query fails.
  const { data: howToVideos } = await supabase
    .from("exercises")
    .select("id, youtube_video_id")
    .not("youtube_video_id", "is", null);
  const howToVideoById = new Map<string, string>(
    (howToVideos ?? []).map((e) => [e.id, e.youtube_video_id])
  );

  // Also separate: these columns come from supabase/exercise_catalog.sql.
  const { data: exerciseDetails } = await supabase
    .from("exercises")
    .select("id, category, equipment")
    .not("category", "is", null);
  const detailsById = new Map<string, { category: string | null; equipment: string | null }>(
    (exerciseDetails ?? []).map((e) => [e.id, e])
  );

  const exerciseLibrary: ExerciseRow[] = exerciseRows.map((e) => ({
    id: e.id,
    name: e.name,
    category: detailsById.get(e.id)?.category ?? null,
    equipment: detailsById.get(e.id)?.equipment ?? null,
    videoId: howToVideoById.get(e.id) ?? null,
    substituteIds: (substituteRows ?? [])
      .filter((s) => s.exercise_id === e.id)
      .map((s) => s.substitute_id),
  }));
  const exerciseNames = exerciseLibrary.map((e) => e.name);

  let allWorkoutRows: WorkoutRow[] = [];
  if (tab === "all") {
    const { data: allBlocks } = await supabase
      .from("conditioning_blocks")
      .select(
        "id, format, workouts!inner(id, title, workout_date, programs!inner(name, athlete_id, track)), conditioning_movements(name)"
      )
      .order("created_at", { ascending: false })
      .limit(500)
      .overrideTypes<
        {
          id: string;
          format: string;
          workouts: UpcomingWorkout;
          conditioning_movements: { name: string }[];
        }[],
        { merge: false }
      >();

    allWorkoutRows = (allBlocks ?? []).map((b) => ({
      id: b.id,
      title: b.workouts.title,
      date: b.workouts.workout_date,
      format: b.format,
      assignee: b.workouts.programs.athlete_id
        ? athleteNameById.get(b.workouts.programs.athlete_id) || "athlete"
        : b.workouts.programs.name,
      movements: b.conditioning_movements.map((m) => m.name),
    }));
  }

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

  const defaultAssignTo = tab === "train" || tab === "built" ? `program:${tab}` : "";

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

      <DevotionalForm
        today={today}
        existingTitle={todaysDevotional?.title ?? ""}
        existingBody={todaysDevotional?.body ?? ""}
      />

      {tab === "all" ? (
        <>
          <AllWorkoutsSearch rows={allWorkoutRows} />
          <ExerciseLibrary exercises={exerciseLibrary} />
        </>
      ) : (
        <>
          <UploadProgramForm athletes={athleteOptions} defaultAssignTo={defaultAssignTo} />

          <AssignWorkoutForm
            athletes={athleteOptions}
            exercises={exerciseNames}
            defaultAssignTo={defaultAssignTo}
          />

          <div className="rounded-2xl border border-stone-800 bg-stone-900 p-5">
            <h2 className="font-display text-xl tracking-wide text-cream">UPCOMING WORKOUTS</h2>
            {scopedWorkouts.length === 0 && (
              <p className="mt-2 text-sm text-stone-400">
                Nothing coming up. Upload a program or assign a workout above.
              </p>
            )}
            <ul className="mt-3 flex max-h-96 flex-col divide-y divide-stone-800 overflow-y-auto">
              {scopedWorkouts.map((w) => {
                const program = w.programs;
                return (
                  <li key={w.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <span className="min-w-0">
                      <span className="font-medium text-cream">{w.title}</span>{" "}
                      <span className="text-stone-400">
                        — {program.athlete_id
                          ? athleteNameById.get(program.athlete_id) || "athlete"
                          : program.name}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-3">
                      <span className="text-stone-500">{w.workout_date}</span>
                      <Link
                        href={`/dashboard/workouts/${w.id}/edit`}
                        aria-label={`Edit ${w.title}`}
                        className="flex items-center gap-1.5 rounded-md border border-stone-700 px-2.5 py-1 text-xs font-medium text-stone-400 transition hover:border-gold hover:text-gold"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Link>
                      <DeleteWorkoutButton workoutId={w.id} workoutTitle={w.title} />
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </>
      )}

      {tab === "one_on_one" && (
        <CoachingCodes
          codes={(codes ?? []).map((c) => ({
            code: c.code,
            used: c.used_at !== null,
            usedBy: athleteNameById.get(c.used_by) ?? null,
          }))}
        />
      )}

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
