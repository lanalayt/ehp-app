import Link from "next/link";
import { Dumbbell, Flame, CalendarCheck, ChevronLeft, ChevronRight, Flag, Timer } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getToday } from "@/lib/today";
import { addDays, formatDate, isDate } from "@/lib/dates";
import { bestEstimatedMax, roundToNearest } from "@/lib/one-rep-max";
import SetLogger from "./set-logger";
import VideoUploader from "./video-uploader";
import ConditioningLogger from "./conditioning-logger";
import SubstituteLiftPicker from "./substitute-lift-picker";

const dayLink =
  "flex items-center gap-1 rounded-md border border-stone-700 px-3 py-1.5 text-sm font-medium text-cream transition hover:border-gold hover:text-gold";

type ExerciseRow = {
  id: string;
  workout_id: string;
  section: string;
  name: string;
  target_sets: number;
  target_reps: string;
  target_weight: string | null;
  target_percent: number | null;
  order_index: number;
  exercise_id: string | null;
  substituted_exercise_id: string | null;
  substitute: { name: string } | null;
};

type HistoryLogRow = {
  workout_exercise_id: string;
  reps_completed: number | null;
  weight_used: number | null;
  workout_exercises: {
    exercise_id: string | null;
    substituted_exercise_id: string | null;
    section: string;
    workouts: { workout_date: string; title: string };
  };
};

function effectiveExerciseId(row: HistoryLogRow) {
  return row.workout_exercises.substituted_exercise_id ?? row.workout_exercises.exercise_id;
}

export default async function AthleteView({
  userId,
  date: requestedDate,
  early,
  confirmEarly,
}: {
  userId: string;
  date: unknown;
  early?: unknown;
  confirmEarly?: unknown;
}) {
  const supabase = await createClient();

  const today = await getToday();
  const date = isDate(requestedDate) ? requestedDate : today;
  const isFuture = date > today;
  const isEarlyUnlocked = String(early) === "1";
  const isConfirmingEarly = String(confirmEarly) === "1";
  const unlocked = !isFuture || isEarlyUnlocked;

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
        .select(
          "id, workout_id, section, name, target_sets, target_reps, target_weight, target_percent, order_index, exercise_id, substituted_exercise_id, substitute:exercises!workout_exercises_substituted_exercise_id_fkey(name)"
        )
        .in("workout_id", workoutIds)
        .order("order_index")
        .overrideTypes<ExerciseRow[], { merge: false }>()
    : { data: [] };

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

  const { data: logs } = exerciseIds.length
    ? await supabase
        .from("set_logs")
        .select("workout_exercise_id, set_number, reps_completed, weight_used")
        .in("workout_exercise_id", exerciseIds)
        .eq("athlete_id", userId)
    : { data: [] };

  // Full history (not just today) so "last time" and the recommended-weight
  // estimate can look further back than whatever's assigned right now.
  const { data: historyLogs } = await supabase
    .from("set_logs")
    .select(
      "workout_exercise_id, reps_completed, weight_used, workout_exercises!inner(exercise_id, substituted_exercise_id, section, workouts!inner(workout_date, title))"
    )
    .eq("athlete_id", userId)
    .overrideTypes<HistoryLogRow[], { merge: false }>();

  const priorWeightsLogs = (historyLogs ?? []).filter(
    (l) =>
      l.workout_exercises.section === "weights" &&
      l.workout_exercises.workouts.workout_date < date
  );

  const { data: videos } = exerciseIds.length
    ? await supabase
        .from("lift_videos")
        .select("id, workout_exercise_id, coach_feedback, created_at")
        .in("workout_exercise_id", exerciseIds)
        .eq("athlete_id", userId)
        .order("created_at", { ascending: false })
    : { data: [] };

  const { data: conditioningBlocks } = workoutIds.length
    ? await supabase
        .from("conditioning_blocks")
        .select("id, workout_id, format, time_cap_minutes, rounds, rest_seconds, notes")
        .in("workout_id", workoutIds)
    : { data: [] };

  const blockIds = (conditioningBlocks ?? []).map((b) => b.id);

  const { data: movements } = blockIds.length
    ? await supabase
        .from("conditioning_movements")
        .select("id, conditioning_block_id, name, reps_or_distance, order_index")
        .in("conditioning_block_id", blockIds)
        .order("order_index")
    : { data: [] };

  const { data: conditioningLogs } = blockIds.length
    ? await supabase
        .from("conditioning_logs")
        .select("conditioning_block_id, result")
        .in("conditioning_block_id", blockIds)
        .eq("athlete_id", userId)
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
        const warmupItems = workoutExercises.filter((ex) => ex.section === "warmup");
        const weightsItems = workoutExercises.filter((ex) => ex.section === "weights");
        const conditioningBlock = (conditioningBlocks ?? []).find(
          (b) => b.workout_id === workout.id
        );
        const conditioningBlockMovements = conditioningBlock
          ? (movements ?? []).filter((m) => m.conditioning_block_id === conditioningBlock.id)
          : [];
        const conditioningLog = conditioningBlock
          ? (conditioningLogs ?? []).find(
              (l) => l.conditioning_block_id === conditioningBlock.id
            )
          : undefined;

        const totalCount = weightsItems.length + (conditioningBlock ? 1 : 0);
        const completedCount =
          weightsItems.filter((ex) =>
            (logs ?? []).some((l) => l.workout_exercise_id === ex.id)
          ).length + (conditioningBlock && conditioningLog ? 1 : 0);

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
              {isFuture && !isEarlyUnlocked && (
                <div className="mt-2">
                  {isConfirmingEarly ? (
                    <div className="flex flex-col gap-2 rounded-xl border border-gold/40 bg-gold/10 p-3 text-sm text-cream">
                      <p>
                        This workout is scheduled for{" "}
                        {formatDate(date, { weekday: "long", month: "long", day: "numeric" })}.
                        Start it today instead?
                      </p>
                      <div className="flex gap-4">
                        <Link
                          href={`/dashboard?date=${date}&early=1`}
                          className="font-semibold text-gold underline"
                        >
                          Yes, start it now
                        </Link>
                        <Link href={`/dashboard?date=${date}`} className="text-stone-400 underline">
                          Cancel
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-start gap-1">
                      <p className="text-sm text-stone-400">
                        Coming up. You can log your sets on the day.
                      </p>
                      <Link
                        href={`/dashboard?date=${date}&confirmEarly=1`}
                        className="text-sm font-semibold text-gold underline"
                      >
                        Start this workout today instead
                      </Link>
                    </div>
                  )}
                </div>
              )}
              {isFuture && isEarlyUnlocked && (
                <p className="mt-2 text-sm text-gold">
                  Starting this early — originally scheduled for{" "}
                  {formatDate(date, { weekday: "long", month: "long", day: "numeric" })}.
                </p>
              )}
              {unlocked && totalCount > 0 && (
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

            {warmupItems.length > 0 && (
              <div className="rounded-2xl border border-stone-800 bg-stone-900 p-5">
                <div className="flex items-center gap-2">
                  <Flag className="h-4 w-4 text-gold" />
                  <h2 className="font-display text-lg tracking-wide text-cream">WARMUP</h2>
                </div>
                <ul className="mt-2 flex flex-col gap-1.5">
                  {warmupItems.map((item) => (
                    <li key={item.id} className="flex items-center gap-2 text-sm text-stone-300">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                      {item.name}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {weightsItems.length > 0 && (
              <div className="rounded-2xl border border-stone-800 bg-stone-900 p-5">
                <div className="flex items-center gap-2">
                  <Dumbbell className="h-4 w-4 text-gold" />
                  <h2 className="font-display text-lg tracking-wide text-cream">WEIGHTS</h2>
                </div>
                <div className="mt-3 flex flex-col gap-5">
                  {weightsItems.map((exercise) => {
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
                    const recommendedWeight =
                      exercise.target_percent && bestMax > 0
                        ? roundToNearest((bestMax * exercise.target_percent) / 100, 5)
                        : null;

                    const sessionBest = new Map<
                      string,
                      { date: string; weight: number; reps: number }
                    >();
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

                    return (
                      <div
                        key={exercise.id}
                        className="border-t border-stone-800 pt-4 first:border-t-0 first:pt-0"
                      >
                        <h3 className="font-medium text-cream">
                          {exercise.substitute?.name ?? exercise.name}
                        </h3>
                        {exercise.substitute && (
                          <p className="text-xs text-stone-500">
                            Swapped from {exercise.name}
                          </p>
                        )}
                        <p className="mt-1 text-sm text-stone-400">
                          {exercise.target_sets} sets × {exercise.target_reps}
                          {exercise.target_weight ? ` @ ${exercise.target_weight}` : ""}
                          {exercise.target_percent ? ` @ ${exercise.target_percent}%` : ""}
                        </p>

                        {recommendedWeight && (
                          <p className="text-sm text-gold">
                            Recommended: {recommendedWeight} lb ({exercise.target_percent}% of
                            est. {Math.round(bestMax)} lb max)
                          </p>
                        )}

                        {recentSessions.length > 0 && (
                          <p className="text-xs text-stone-500">
                            Last time:{" "}
                            {recentSessions
                              .map(
                                (s) =>
                                  `${formatDate(s.date, { month: "short", day: "numeric" })} — ${s.weight} lb × ${s.reps}`
                              )
                              .join(" · ")}
                          </p>
                        )}

                        {exercise.exercise_id && substituteChoices.length > 0 && (
                          <SubstituteLiftPicker
                            workoutExerciseId={exercise.id}
                            originalName={exercise.name}
                            options={substituteChoices}
                            currentSubstituteId={exercise.substituted_exercise_id}
                          />
                        )}

                        {unlocked && (
                          <>
                            <SetLogger
                              workoutExerciseId={exercise.id}
                              targetSets={exercise.target_sets}
                              existingLogs={(logs ?? []).filter(
                                (l) => l.workout_exercise_id === exercise.id
                              )}
                              recommendedWeight={recommendedWeight}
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
                </div>
              </div>
            )}

            {conditioningBlock && (
              <div className="rounded-2xl border border-stone-800 bg-stone-900 p-5">
                <div className="flex items-center gap-2">
                  <Timer className="h-4 w-4 text-gold" />
                  <h2 className="font-display text-lg tracking-wide text-cream">CONDITIONING</h2>
                </div>
                <p className="mt-1 text-sm font-medium text-gold">{conditioningBlock.format}</p>
                <p className="text-sm text-stone-400">
                  {[
                    conditioningBlock.time_cap_minutes && `${conditioningBlock.time_cap_minutes} min cap`,
                    conditioningBlock.rounds && `${conditioningBlock.rounds} rounds`,
                    conditioningBlock.rest_seconds && `${conditioningBlock.rest_seconds}s rest`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <ul className="mt-2 flex flex-col gap-1 text-sm text-stone-300">
                  {conditioningBlockMovements.map((m) => (
                    <li key={m.id}>
                      {m.name}
                      {m.reps_or_distance ? ` — ${m.reps_or_distance}` : ""}
                    </li>
                  ))}
                </ul>
                {conditioningBlock.notes && (
                  <p className="mt-2 text-sm text-stone-500">{conditioningBlock.notes}</p>
                )}
                {!isFuture && (
                  <ConditioningLogger
                    conditioningBlockId={conditioningBlock.id}
                    existingResult={conditioningLog?.result}
                  />
                )}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
