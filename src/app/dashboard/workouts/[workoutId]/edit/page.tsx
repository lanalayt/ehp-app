import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DeleteWorkoutButton from "@/app/dashboard/delete-workout-button";
import EditWorkoutForm, {
  type EditWarmupRow,
  type EditWeightsRow,
  type EditMovementRow,
} from "@/app/dashboard/edit-workout-form";

export default async function EditWorkoutPage({
  params,
}: {
  params: Promise<{ workoutId: string }>;
}) {
  const { workoutId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (profile?.role !== "coach") redirect("/dashboard");

  // RLS limits this to a workout in one of the coach's own programs.
  const { data: workout } = await supabase
    .from("workouts")
    .select("id, title, workout_date, notes, programs!inner(track)")
    .eq("id", workoutId)
    .maybeSingle()
    .overrideTypes<{
      id: string;
      title: string;
      workout_date: string;
      notes: string | null;
      programs: { track: string | null };
    }>();
  if (!workout) redirect("/dashboard");

  const returnTab = workout.programs.track ?? "one_on_one";

  const { data: exerciseRows } = await supabase
    .from("workout_exercises")
    .select(
      "id, section, name, target_sets, target_reps, target_weight, target_percent, rest_seconds, is_timed, order_index"
    )
    .eq("workout_id", workoutId)
    .order("order_index");

  const warmup: EditWarmupRow[] = (exerciseRows ?? [])
    .filter((e) => e.section === "warmup")
    .map((e) => ({ id: e.id, name: e.name }));

  const weights: EditWeightsRow[] = (exerciseRows ?? [])
    .filter((e) => e.section === "weights")
    .map((e) => ({
      id: e.id,
      name: e.name,
      sets: e.target_sets,
      reps: e.target_reps,
      weight: e.target_weight ?? "",
      percent: e.target_percent,
      rest: e.rest_seconds,
      isTimed: e.is_timed,
    }));

  const { data: block } = await supabase
    .from("conditioning_blocks")
    .select("id, format, time_cap_minutes, rounds, rest_seconds, notes")
    .eq("workout_id", workoutId)
    .maybeSingle();

  let conditioning = null;
  if (block) {
    const { data: movementRows } = await supabase
      .from("conditioning_movements")
      .select("id, name, reps_or_distance")
      .eq("conditioning_block_id", block.id)
      .order("order_index");

    const movements: EditMovementRow[] = (movementRows ?? []).map((m) => ({
      id: m.id,
      name: m.name,
      repsOrDistance: m.reps_or_distance ?? "",
    }));

    conditioning = {
      blockId: block.id,
      format: block.format,
      timeCap: block.time_cap_minutes,
      rounds: block.rounds,
      rest: block.rest_seconds,
      notes: block.notes ?? "",
      movements,
    };
  }

  const { data: exerciseLibrary } = await supabase.from("exercises").select("name").order("name");
  const exerciseNames = (exerciseLibrary ?? []).map((e) => e.name);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <Link href="/dashboard" className="text-sm font-medium text-gold">
          ← Back to dashboard
        </Link>
        <DeleteWorkoutButton workoutId={workoutId} workoutTitle={workout.title} />
      </div>

      <EditWorkoutForm
        workoutId={workoutId}
        title={workout.title}
        workoutDate={workout.workout_date}
        notes={workout.notes ?? ""}
        returnTab={returnTab}
        warmup={warmup}
        weights={weights}
        conditioning={conditioning}
        exercises={exerciseNames}
      />
    </div>
  );
}
