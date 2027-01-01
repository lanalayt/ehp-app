import { Trophy } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import ConditioningLeaderboard from "./conditioning-leaderboard";

export default async function LeaderboardView({
  userId,
  date,
}: {
  userId: string;
  date: string;
}) {
  const supabase = await createClient();

  // RLS limits this to the athlete's program and own workouts.
  const { data: workouts } = await supabase
    .from("workouts")
    .select("id")
    .eq("workout_date", date);

  const workoutIds = (workouts ?? []).map((w) => w.id);

  const { data: blocks } = workoutIds.length
    ? await supabase
        .from("conditioning_blocks")
        .select("id, name, format, time_cap_minutes")
        .in("workout_id", workoutIds)
    : { data: [] };

  if (!blocks || blocks.length === 0) {
    return (
      <p className="rounded-2xl border border-stone-800 bg-stone-900 p-6 text-center text-sm text-stone-400">
        No conditioning assigned for this day.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {blocks.map((block) => (
        <div key={block.id} className="rounded-2xl border border-stone-800 bg-stone-900 p-6">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-gold" />
            <h2 className="font-display text-2xl tracking-wide text-cream">
              {block.name || "CONDITIONING"}
            </h2>
          </div>
          <p className="mt-1 text-sm font-medium text-gold">{block.format}</p>
          <ConditioningLeaderboard
            conditioningBlockId={block.id}
            timeCapMinutes={block.time_cap_minutes}
            userId={userId}
          />
        </div>
      ))}
    </div>
  );
}
