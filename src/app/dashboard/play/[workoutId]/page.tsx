import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft, ChevronRight, Timer, Trophy, X } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getWorkoutPlayerData, type WeightsExerciseData } from "@/lib/workout-player-data";
import SupersetPlayer from "@/app/dashboard/superset-player";
import WarmupChecklist from "@/app/dashboard/warmup-checklist";

type Step = { type: "warmup" } | { type: "weights"; indices: number[] };

// "1A"/"1B" share a group (superset); "2" is its own group of one. Exercises
// without a label (older workouts) each get a unique group, so they never
// accidentally merge.
function groupNumber(exercise: WeightsExerciseData, fallback: number) {
  const match = exercise.displayLabel?.match(/^(\d+)/);
  return match ? parseInt(match[1], 10) : fallback;
}

function groupWeightsSteps(weightsExercises: WeightsExerciseData[]): number[][] {
  const groups: number[][] = [];
  weightsExercises.forEach((exercise, i) => {
    const g = groupNumber(exercise, i);
    const lastGroup = groups[groups.length - 1];
    const lastG = lastGroup ? groupNumber(weightsExercises[lastGroup[0]], lastGroup[0]) : null;
    if (lastGroup && lastG === g) {
      lastGroup.push(i);
    } else {
      groups.push([i]);
    }
  });
  return groups;
}

export default async function PlayPage({
  params,
  searchParams,
}: {
  params: Promise<{ workoutId: string }>;
  searchParams: Promise<{ step?: string }>;
}) {
  const { workoutId } = await params;
  const { step: stepParam } = await searchParams;

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Row level security limits this to a workout the athlete can actually see.
  const { data: workout } = await supabase
    .from("workouts")
    .select("id, title, workout_date")
    .eq("id", workoutId)
    .maybeSingle();

  if (!workout) redirect("/dashboard");

  const { warmupItems, weightsExercises, conditioning } = await getWorkoutPlayerData(
    supabase,
    user.id,
    workout
  );

  const steps: Step[] = [
    ...(warmupItems.length > 0 ? [{ type: "warmup" as const }] : []),
    ...groupWeightsSteps(weightsExercises).map((indices) => ({
      type: "weights" as const,
      indices,
    })),
  ];

  const requested = parseInt(stepParam ?? "0", 10) || 0;
  const stepIndex = Math.min(Math.max(requested, 0), Math.max(steps.length - 1, 0));
  const step = steps[stepIndex];

  const prevHref = stepIndex > 0 ? `/dashboard/play/${workoutId}?step=${stepIndex - 1}` : null;
  const nextHref =
    stepIndex < steps.length - 1 ? `/dashboard/play/${workoutId}?step=${stepIndex + 1}` : null;

  const arrowButton =
    "flex h-12 w-12 items-center justify-center rounded-full border border-stone-700 bg-black/90 text-stone-300 transition hover:border-gold hover:text-gold sm:h-14 sm:w-14";

  const percentComplete =
    steps.length > 0 ? Math.round(((stepIndex + 1) / steps.length) * 100) : 0;

  const isLastStep = steps.length > 0 && stepIndex === steps.length - 1;
  const totalVolume = weightsExercises.reduce(
    (sum, ex) =>
      sum +
      ex.existingLogs.reduce((s, l) => s + (l.reps_completed ?? 0) * (l.weight_used ?? 0), 0),
    0
  );

  return (
    <div className="flex flex-col gap-4 pb-20">
      {/* Anchored near the top rather than vertically centered on the whole
          viewport — centering made them drift over the active set's Log It
          button on shorter exercises or once the athlete scrolled down. */}
      {prevHref && (
        <div className="fixed left-0 top-24 z-20 pl-3 sm:top-28 sm:pl-6">
          <Link href={prevHref} aria-label="Previous" className={arrowButton}>
            <ChevronLeft className="h-6 w-6 sm:h-7 sm:w-7" />
          </Link>
        </div>
      )}
      {nextHref && (
        <div className="fixed right-0 top-24 z-20 pr-3 sm:top-28 sm:pr-6">
          <Link href={nextHref} aria-label="Next" className={arrowButton}>
            <ChevronRight className="h-6 w-6 sm:h-7 sm:w-7" />
          </Link>
        </div>
      )}

      <div className="px-8 sm:px-14">
        {!step && (
          <p className="text-center text-stone-400">
            Nothing&apos;s been added to this workout yet.
          </p>
        )}
        {step?.type === "warmup" && <WarmupChecklist items={warmupItems} />}
        {step?.type === "weights" && (
          <SupersetPlayer
            key={step.indices.join("-")}
            exercises={step.indices.map((i) => weightsExercises[i])}
          />
        )}
        {isLastStep && (
          <div className="mt-8 flex flex-col items-center gap-4 rounded-2xl border border-gold/30 bg-gold/5 p-6 text-center">
            <Trophy className="h-8 w-8 text-gold" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-stone-500">
                Last step
              </p>
              {totalVolume > 0 ? (
                <p className="mt-1">
                  <span className="font-display text-4xl text-gold">
                    {Math.round(totalVolume).toLocaleString()}
                  </span>{" "}
                  <span className="text-stone-400">lb moved today</span>
                </p>
              ) : (
                <p className="mt-1 text-stone-400">Finish logging, then wrap it up.</p>
              )}
            </div>

            {conditioning && !conditioning.existingResult ? (
              <>
                <p className="flex items-center gap-2 text-sm text-stone-300">
                  <Timer className="h-4 w-4 text-gold" />
                  Conditioning is on the schedule for this workout.
                </p>
                <div className="flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
                  <Link
                    href={`/dashboard?view=conditioning&date=${workout.workout_date}`}
                    className="rounded-full bg-gold px-6 py-2.5 text-sm font-semibold text-black transition hover:brightness-110"
                  >
                    Start Conditioning
                  </Link>
                  <Link
                    href="/dashboard"
                    className="rounded-full border border-stone-700 px-6 py-2.5 text-sm font-semibold text-cream transition hover:border-gold hover:text-gold"
                  >
                    Save for later
                  </Link>
                </div>
              </>
            ) : (
              <Link
                href="/dashboard"
                className="rounded-full bg-gold px-6 py-2.5 text-sm font-semibold text-black transition hover:brightness-110"
              >
                Finish Workout
              </Link>
            )}
          </div>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between border-t border-stone-800 bg-black/95 px-5 py-3 backdrop-blur">
        <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">
          {steps.length > 0 ? `${percentComplete}% Complete` : workout.title}
        </span>
        <Link
          href="/dashboard"
          aria-label="Exit workout"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-gold text-black transition hover:brightness-110"
        >
          <X className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
