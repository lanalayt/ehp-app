import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAllExercises } from "@/lib/exercise-list";
import DeleteWorkoutButton from "@/app/dashboard/delete-workout-button";
import type { SetTarget, WeightsRowState } from "@/app/dashboard/weights-row";
import EditWorkoutForm, {
  type EditWarmupRow,
  type EditConditioning,
} from "@/app/dashboard/edit-workout-form";

let rowKey = 0;
function nextKey() {
  rowKey += 1;
  return rowKey;
}

function groupNumber(displayLabel: string | null, fallbackIndex: number) {
  const match = displayLabel?.match(/^(\d+)/);
  return match ? parseInt(match[1], 10) : fallbackIndex + 1;
}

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
      "id, section, name, target_sets, target_reps, target_weight, target_percent, rest_seconds, is_timed, display_label, set_targets, order_index"
    )
    .eq("workout_id", workoutId)
    .order("order_index");

  const warmup: EditWarmupRow[] = (exerciseRows ?? [])
    .filter((e) => e.section === "warmup")
    .map((e) => ({ id: e.id, name: e.name, reps: e.target_reps || "" }));

  const weightsGroups: { groupId: number; number: number; rows: WeightsRowState[] }[] = [];
  (exerciseRows ?? [])
    .filter((e) => e.section === "weights")
    .forEach((e, i) => {
      const sets: SetTarget[] =
        (e.set_targets as SetTarget[] | null) ??
        Array.from({ length: e.target_sets || 1 }, () => ({
          reps: e.target_reps || "",
          weight: e.target_weight ?? "",
          percent: e.target_percent != null ? String(e.target_percent) : "",
        }));

      const row: WeightsRowState = {
        rowId: nextKey(),
        dbId: e.id,
        exerciseName: e.name,
        sets,
        restSeconds: e.rest_seconds != null ? String(e.rest_seconds) : "",
        timed: e.is_timed,
        // Already-saved exercises start locked (collapsed to a summary) —
        // the coach taps Edit on just the one they came here to change.
        locked: true,
      };

      const gNum = groupNumber(e.display_label, i);
      const lastGroup = weightsGroups[weightsGroups.length - 1];
      if (lastGroup && lastGroup.number === gNum) {
        lastGroup.rows.push(row);
      } else {
        weightsGroups.push({ groupId: nextKey(), number: gNum, rows: [row] });
      }
    });

  // .limit(1) instead of .maybeSingle() — a workout should only ever have
  // one conditioning block, but .maybeSingle() errors (and the form silently
  // shows nothing) if a duplicate ever sneaks in.
  const { data: blockRows } = await supabase
    .from("conditioning_blocks")
    .select("id, name, format, time_cap_minutes, rounds, work_seconds, rest_seconds, notes")
    .eq("workout_id", workoutId)
    .order("created_at", { ascending: true })
    .limit(1);
  const block = blockRows?.[0] ?? null;

  let conditioning: EditConditioning | null = null;
  if (block) {
    const { data: movementRows } = await supabase
      .from("conditioning_movements")
      .select("id, name, reps_or_distance")
      .eq("conditioning_block_id", block.id)
      .order("order_index");

    conditioning = {
      blockId: block.id,
      name: block.name ?? "",
      format: block.format,
      timeCap: block.time_cap_minutes,
      rounds: block.rounds,
      work: block.work_seconds,
      rest: block.rest_seconds,
      notes: block.notes ?? "",
      movements: (movementRows ?? []).map((m) => ({
        id: m.id,
        name: m.name,
        repsOrDistance: m.reps_or_distance ?? "",
      })),
    };
  }

  const exerciseNames = (await getAllExercises(supabase)).map((e) => e.name);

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
        weightsGroups={weightsGroups.map(({ groupId, rows }) => ({ groupId, rows }))}
        conditioning={conditioning}
        exercises={exerciseNames}
      />
    </div>
  );
}
