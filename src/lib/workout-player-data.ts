import type { createClient } from "@/lib/supabase/server";
import { bestEstimatedMax, roundToNearest } from "@/lib/one-rep-max";

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

export type WarmupItem = { id: string; name: string; repsOrDistance: string | null };

export type ConditioningData = {
  id: string;
  name: string | null;
  format: string;
  timeCapMinutes: number | null;
  rounds: number | null;
  workSeconds: number | null;
  restSeconds: number | null;
  notes: string | null;
  movements: { id: string; name: string; repsOrDistance: string | null }[];
  existingResult: string | null;
};

export type SetTarget = { reps: string; weight: string; percent: string };

export type WeightsExerciseData = {
  id: string;
  displayLabel: string | null;
  displayName: string;
  setTargets: SetTarget[] | null;
  originalName: string;
  wasSubstituted: boolean;
  targetSets: number;
  targetReps: string;
  targetWeight: string | null;
  targetPercent: number | null;
  restSeconds: number | null;
  isTimed: boolean;
  bestMax: number;
  maxWeight: number;
  recommendedWeight: number | null;
  lastSessionSets: Record<number, { reps: number; weight: number }>;
  recentSessions: { date: string; weight: number; reps: number }[];
  substituteChoices: { id: string; name: string }[];
  substitutedExerciseId: string | null;
  existingLogs: { set_number: number; reps_completed: number | null; weight_used: number | null }[];
  video: { coachFeedback: string | null } | null;
  howToVideoId: string | null;
};

type ExerciseRow = {
  id: string;
  section: string;
  name: string;
  display_label: string | null;
  set_targets: SetTarget[] | null;
  target_sets: number;
  target_reps: string;
  target_weight: string | null;
  target_percent: number | null;
  rest_seconds: number | null;
  is_timed: boolean;
  exercise_id: string | null;
  substituted_exercise_id: string | null;
  substitute: { name: string } | null;
};

type HistoryLogRow = {
  workout_exercise_id: string;
  set_number: number;
  reps_completed: number | null;
  weight_used: number | null;
  workout_exercises: {
    exercise_id: string | null;
    substituted_exercise_id: string | null;
    section: string;
    workouts: { workout_date: string };
  };
};

function effectiveExerciseId(row: HistoryLogRow) {
  return row.workout_exercises.substituted_exercise_id ?? row.workout_exercises.exercise_id;
}

// Everything needed to render one workout — the athlete's own Warmup checklist,
// Weights (with estimated maxes, recommended weight and recent history), and
// Conditioning. Used by both the dashboard list view and the /play guided view,
// so the two can never drift out of sync.
export async function getWorkoutPlayerData(
  supabase: SupabaseServerClient,
  userId: string,
  workout: { id: string; workout_date: string }
): Promise<{
  warmupItems: WarmupItem[];
  weightsExercises: WeightsExerciseData[];
  conditioning: ConditioningData | null;
}> {
  const { data: exercises } = await supabase
    .from("workout_exercises")
    .select(
      "id, section, name, display_label, set_targets, target_sets, target_reps, target_weight, target_percent, rest_seconds, is_timed, order_index, exercise_id, substituted_exercise_id, substitute:exercises!workout_exercises_substituted_exercise_id_fkey(name)"
    )
    .eq("workout_id", workout.id)
    .order("order_index")
    .overrideTypes<ExerciseRow[], { merge: false }>();

  const exerciseIds = (exercises ?? []).map((e) => e.id);

  const exerciseIdsInUse = Array.from(
    new Set(
      (exercises ?? [])
        .filter((e) => e.section === "weights" && e.exercise_id)
        .map((e) => e.exercise_id as string)
    )
  );

  const { data: substituteOptions } = exerciseIdsInUse.length
    ? await supabase
        .from("exercise_substitutes")
        .select(
          "exercise_id, substitute:exercises!exercise_substitutes_substitute_id_fkey(id, name)"
        )
        .in("exercise_id", exerciseIdsInUse)
        .overrideTypes<
          { exercise_id: string; substitute: { id: string; name: string } }[],
          { merge: false }
        >()
    : { data: [] };

  // Matched by name, not id, because imported workouts aren't linked to the
  // library. If this query fails, lifts just show without a how-to video.
  const { data: howToVideos } = await supabase
    .from("exercises")
    .select("name, youtube_video_id")
    .not("youtube_video_id", "is", null);
  const howToVideoByName = new Map<string, string>(
    (howToVideos ?? []).map((e) => [e.name.trim().toLowerCase(), e.youtube_video_id])
  );

  const { data: logs } = exerciseIds.length
    ? await supabase
        .from("set_logs")
        .select("workout_exercise_id, set_number, reps_completed, weight_used")
        .in("workout_exercise_id", exerciseIds)
        .eq("athlete_id", userId)
    : { data: [] };

  const { data: historyLogs } = await supabase
    .from("set_logs")
    .select(
      "workout_exercise_id, set_number, reps_completed, weight_used, workout_exercises!inner(exercise_id, substituted_exercise_id, section, workouts!inner(workout_date))"
    )
    .eq("athlete_id", userId)
    .overrideTypes<HistoryLogRow[], { merge: false }>();

  const priorWeightsLogs = (historyLogs ?? []).filter(
    (l) =>
      l.workout_exercises.section === "weights" &&
      l.workout_exercises.workouts.workout_date < workout.workout_date
  );

  const { data: videos } = exerciseIds.length
    ? await supabase
        .from("lift_videos")
        .select("id, workout_exercise_id, coach_feedback, created_at")
        .in("workout_exercise_id", exerciseIds)
        .eq("athlete_id", userId)
        .order("created_at", { ascending: false })
    : { data: [] };

  // .limit(1) instead of .maybeSingle() — a workout is only ever meant to
  // have one conditioning block, but .maybeSingle() errors (and silently
  // hides the block from the athlete) if a duplicate ever sneaks in.
  const { data: conditioningBlockRows } = await supabase
    .from("conditioning_blocks")
    .select("id, name, format, time_cap_minutes, rounds, work_seconds, rest_seconds, notes")
    .eq("workout_id", workout.id)
    .order("created_at", { ascending: true })
    .limit(1);
  const conditioningBlockRow = conditioningBlockRows?.[0] ?? null;

  let conditioning: ConditioningData | null = null;
  if (conditioningBlockRow) {
    const { data: movements } = await supabase
      .from("conditioning_movements")
      .select("id, name, reps_or_distance")
      .eq("conditioning_block_id", conditioningBlockRow.id)
      .order("order_index");

    const { data: conditioningLog } = await supabase
      .from("conditioning_logs")
      .select("result")
      .eq("conditioning_block_id", conditioningBlockRow.id)
      .eq("athlete_id", userId)
      .maybeSingle();

    conditioning = {
      id: conditioningBlockRow.id,
      name: conditioningBlockRow.name,
      format: conditioningBlockRow.format,
      timeCapMinutes: conditioningBlockRow.time_cap_minutes,
      rounds: conditioningBlockRow.rounds,
      workSeconds: conditioningBlockRow.work_seconds,
      restSeconds: conditioningBlockRow.rest_seconds,
      notes: conditioningBlockRow.notes,
      movements: (movements ?? []).map((m) => ({
        id: m.id,
        name: m.name,
        repsOrDistance: m.reps_or_distance,
      })),
      existingResult: conditioningLog?.result ?? null,
    };
  }

  const warmupItems: WarmupItem[] = (exercises ?? [])
    .filter((e) => e.section === "warmup")
    .map((e) => ({ id: e.id, name: e.name, repsOrDistance: e.target_reps || null }));

  const weightsExercises: WeightsExerciseData[] = (exercises ?? [])
    .filter((e) => e.section === "weights")
    .map((exercise) => {
      const exerciseVideo = (videos ?? []).find(
        (v) => v.workout_exercise_id === exercise.id
      );
      const substituteChoices = (substituteOptions ?? [])
        .filter((s) => s.exercise_id === exercise.exercise_id)
        .map((s) => s.substitute);

      const effectiveId = exercise.substituted_exercise_id ?? exercise.exercise_id;
      const priorLogs = effectiveId
        ? priorWeightsLogs.filter((l) => effectiveExerciseId(l) === effectiveId)
        : [];
      const bestMax = bestEstimatedMax(
        priorLogs.map((l) => ({
          reps: l.reps_completed ?? 0,
          weight: l.weight_used ?? 0,
        }))
      );
      const maxWeight = priorLogs.reduce((max, l) => Math.max(max, l.weight_used ?? 0), 0);

      const lastWorkoutExerciseId = priorLogs.reduce<{ id: string; date: string } | null>(
        (latest, l) => {
          const date = l.workout_exercises.workouts.workout_date;
          return !latest || date > latest.date ? { id: l.workout_exercise_id, date } : latest;
        },
        null
      )?.id;
      const lastSessionSets: Record<number, { reps: number; weight: number }> = {};
      for (const l of priorLogs) {
        if (l.workout_exercise_id === lastWorkoutExerciseId) {
          lastSessionSets[l.set_number] = {
            reps: l.reps_completed ?? 0,
            weight: l.weight_used ?? 0,
          };
        }
      }

      const recommendedWeight =
        exercise.target_percent && bestMax > 0
          ? roundToNearest((bestMax * exercise.target_percent) / 100, 5)
          : null;

      const sessionBest = new Map<string, { date: string; weight: number; reps: number }>();
      for (const l of priorLogs) {
        const weight = l.weight_used ?? 0;
        const existing = sessionBest.get(l.workout_exercise_id);
        if (!existing || weight > existing.weight) {
          sessionBest.set(l.workout_exercise_id, {
            date: l.workout_exercises.workouts.workout_date,
            weight,
            reps: l.reps_completed ?? 0,
          });
        }
      }
      const recentSessions = Array.from(sessionBest.values())
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 3);

      return {
        id: exercise.id,
        displayLabel: exercise.display_label,
        setTargets: exercise.set_targets,
        displayName: exercise.substitute?.name ?? exercise.name,
        originalName: exercise.name,
        wasSubstituted: Boolean(exercise.substitute),
        targetSets: exercise.target_sets,
        targetReps: exercise.target_reps,
        targetWeight: exercise.target_weight,
        targetPercent: exercise.target_percent,
        restSeconds: exercise.rest_seconds,
        isTimed: exercise.is_timed,
        bestMax,
        maxWeight,
        recommendedWeight,
        lastSessionSets,
        recentSessions,
        substituteChoices: exercise.exercise_id ? substituteChoices : [],
        substitutedExerciseId: exercise.substituted_exercise_id,
        existingLogs: (logs ?? []).filter((l) => l.workout_exercise_id === exercise.id),
        howToVideoId:
          howToVideoByName.get(
            (exercise.substitute?.name ?? exercise.name).trim().toLowerCase()
          ) ?? null,
        video: exerciseVideo ? { coachFeedback: exerciseVideo.coach_feedback } : null,
      };
    });

  return { warmupItems, weightsExercises, conditioning };
}
