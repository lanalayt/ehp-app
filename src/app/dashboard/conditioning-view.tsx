import Link from "next/link";
import { Timer, Zap } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getWorkoutPlayerData } from "@/lib/workout-player-data";
import ConditioningLeaderboard from "./conditioning-leaderboard";
import ConditioningTimer from "./conditioning-timer";

export default async function ConditioningView({
  userId,
  date,
}: {
  userId: string;
  date: string;
}) {
  const supabase = await createClient();

  // Row level security limits this to the athlete's program and own workouts.
  const { data: workouts } = await supabase
    .from("workouts")
    .select("id, workout_date")
    .eq("workout_date", date)
    .order("created_at");

  const conditioningBlocks = (
    await Promise.all(
      (workouts ?? []).map(async (workout) => {
        const { conditioning } = await getWorkoutPlayerData(supabase, userId, workout);
        return conditioning;
      })
    )
  ).filter((c) => c !== null);

  return (
    <div className="flex flex-col gap-4">
      <Link
        href="/dashboard/run"
        className="flex items-center justify-between gap-3 rounded-2xl border border-gold/40 bg-gold/5 p-5 transition hover:border-gold"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold">
            <Zap className="h-5 w-5" />
          </span>
          <div>
            <p className="font-display text-xl tracking-wide text-cream">START A RUN</p>
            <p className="text-sm text-stone-400">Track time and distance on your own.</p>
          </div>
        </div>
      </Link>

      {conditioningBlocks.length === 0 ? (
        <p className="rounded-2xl border border-stone-800 bg-stone-900 p-6 text-center text-sm text-stone-400">
          No conditioning assigned for this day.
        </p>
      ) : (
        conditioningBlocks.map((conditioning) => (
          <div key={conditioning.id} className="rounded-2xl border border-stone-800 bg-stone-900 p-6">
            <div className="flex items-center gap-2">
              <Timer className="h-5 w-5 text-gold" />
              <h2 className="font-display text-2xl tracking-wide text-cream">
                {conditioning.name || "CONDITIONING"}
              </h2>
            </div>
            <p className="mt-2 text-sm font-medium text-gold">{conditioning.format}</p>
            <p className="text-sm text-stone-400">
              {[
                conditioning.timeCapMinutes && `${conditioning.timeCapMinutes} min cap`,
                conditioning.rounds && `${conditioning.rounds} rounds`,
                conditioning.workSeconds && `${conditioning.workSeconds}s work`,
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
            <ConditioningTimer
              conditioningBlockId={conditioning.id}
              timeCapMinutes={conditioning.timeCapMinutes}
              existingResult={conditioning.existingResult ?? undefined}
            />
            <ConditioningLeaderboard
              conditioningBlockId={conditioning.id}
              timeCapMinutes={conditioning.timeCapMinutes}
              userId={userId}
            />
          </div>
        ))
      )}
    </div>
  );
}
