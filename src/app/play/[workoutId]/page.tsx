import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getWorkoutPlayerData } from "@/lib/workout-player-data";
import ExercisePlayer from "@/app/dashboard/exercise-player";
import ConditioningLogger from "@/app/dashboard/conditioning-logger";
import WarmupChecklist from "@/app/dashboard/warmup-checklist";

type Step =
  | { type: "warmup" }
  | { type: "weights"; index: number }
  | { type: "conditioning" };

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
    ...weightsExercises.map((_, index) => ({ type: "weights" as const, index })),
    ...(conditioning ? [{ type: "conditioning" as const }] : []),
  ];

  const requested = parseInt(stepParam ?? "0", 10) || 0;
  const stepIndex = Math.min(Math.max(requested, 0), Math.max(steps.length - 1, 0));
  const step = steps[stepIndex];

  const prevHref = stepIndex > 0 ? `/play/${workoutId}?step=${stepIndex - 1}` : null;
  const nextHref = stepIndex < steps.length - 1 ? `/play/${workoutId}?step=${stepIndex + 1}` : null;

  return (
    <div className="min-h-screen bg-black">
      <header className="flex items-center justify-between border-b border-stone-800 px-5 py-4">
        <span className="text-xs font-semibold uppercase tracking-widest text-stone-500">
          {steps.length > 0 ? `Step ${stepIndex + 1} of ${steps.length}` : workout.title}
        </span>
        <Link
          href="/dashboard"
          className="flex items-center justify-center rounded-full border border-stone-700 p-1.5 text-stone-400 transition hover:border-gold hover:text-gold"
        >
          <X className="h-4 w-4" />
        </Link>
      </header>

      {prevHref && (
        <Link
          href={prevHref}
          aria-label="Previous"
          className="fixed left-3 top-1/2 z-10 -translate-y-1/2 rounded-full border border-stone-700 bg-black/90 p-3 text-stone-300 transition hover:border-gold hover:text-gold sm:left-6"
        >
          <ChevronLeft className="h-6 w-6" />
        </Link>
      )}
      {nextHref && (
        <Link
          href={nextHref}
          aria-label="Next"
          className="fixed right-3 top-1/2 z-10 -translate-y-1/2 rounded-full border border-stone-700 bg-black/90 p-3 text-stone-300 transition hover:border-gold hover:text-gold sm:right-6"
        >
          <ChevronRight className="h-6 w-6" />
        </Link>
      )}

      <main className="mx-auto max-w-xl px-14 py-10 sm:px-16">
        {!step && (
          <p className="text-center text-stone-400">
            Nothing&apos;s been added to this workout yet.
          </p>
        )}
        {step?.type === "warmup" && <WarmupChecklist items={warmupItems} />}
        {step?.type === "weights" && (
          <ExercisePlayer exercise={weightsExercises[step.index]} unlocked />
        )}
        {step?.type === "conditioning" && conditioning && (
          <div>
            <h1 className="font-display text-3xl tracking-wide text-cream">CONDITIONING</h1>
            <p className="mt-2 text-sm font-medium text-gold">{conditioning.format}</p>
            <p className="text-sm text-stone-400">
              {[
                conditioning.timeCapMinutes && `${conditioning.timeCapMinutes} min cap`,
                conditioning.rounds && `${conditioning.rounds} rounds`,
                conditioning.restSeconds && `${conditioning.restSeconds}s rest`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <ul className="mt-3 flex flex-col gap-1.5 text-sm text-stone-300">
              {conditioning.movements.map((m) => (
                <li key={m.id}>
                  {m.name}
                  {m.repsOrDistance ? ` — ${m.repsOrDistance}` : ""}
                </li>
              ))}
            </ul>
            {conditioning.notes && (
              <p className="mt-3 text-sm text-stone-500">{conditioning.notes}</p>
            )}
            <ConditioningLogger
              conditioningBlockId={conditioning.id}
              existingResult={conditioning.existingResult ?? undefined}
            />
          </div>
        )}
      </main>
    </div>
  );
}
