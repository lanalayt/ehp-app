import { Trophy } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

type LeaderboardRow = {
  athlete_id: string;
  result: string;
  elapsed_seconds: number | null;
  profiles: { full_name: string | null } | null;
};

// Best-effort: pull the leading number(s) out of a freeform result like
// "14 rounds + 5 reps" so AMRAP-style results can still be ranked without
// forcing every coach format into structured fields.
function leadingNumbers(text: string): [number, number] {
  const nums = (text.match(/\d+/g) ?? []).map(Number);
  return [nums[0] ?? 0, nums[1] ?? 0];
}

export default async function ConditioningLeaderboard({
  conditioningBlockId,
  timeCapMinutes,
  userId,
}: {
  conditioningBlockId: string;
  timeCapMinutes: number | null;
  userId: string;
}) {
  const supabase = await createClient();

  // RLS returns this athlete's own entry plus anyone else's who opted in
  // (shared_to_leaderboard = true) for this same conditioning block.
  const { data: rows } = await supabase
    .from("conditioning_logs")
    .select(
      "athlete_id, result, elapsed_seconds, profiles!conditioning_logs_athlete_id_fkey(full_name)"
    )
    .eq("conditioning_block_id", conditioningBlockId)
    .overrideTypes<LeaderboardRow[], { merge: false }>();

  const entries = rows ?? [];
  if (entries.length === 0) return null;

  // No time cap (e.g. "For Time") means faster is better and elapsed time is
  // directly comparable. A time cap (e.g. AMRAP) means everyone who ran the
  // clock out ties on time, so rank on the result text instead.
  const sorted = [...entries].sort((a, b) => {
    if (!timeCapMinutes && a.elapsed_seconds != null && b.elapsed_seconds != null) {
      return a.elapsed_seconds - b.elapsed_seconds;
    }
    const [aMain, aSub] = leadingNumbers(a.result);
    const [bMain, bSub] = leadingNumbers(b.result);
    return bMain - aMain || bSub - aSub;
  });

  return (
    <div className="mt-4 rounded-xl border border-stone-800 bg-black/40 p-4">
      <div className="flex items-center gap-2">
        <Trophy className="h-4 w-4 text-gold" />
        <h3 className="text-sm font-semibold uppercase tracking-wide text-stone-300">
          Leaderboard
        </h3>
      </div>
      <ul className="mt-2 flex flex-col divide-y divide-stone-800">
        {sorted.map((row, i) => (
          <li
            key={row.athlete_id}
            className={`flex items-center justify-between gap-3 py-1.5 text-sm ${
              row.athlete_id === userId ? "text-gold" : "text-stone-300"
            }`}
          >
            <span className="flex items-center gap-2">
              <span className="w-5 shrink-0 text-xs font-semibold text-stone-500">{i + 1}</span>
              {row.profiles?.full_name ?? "Athlete"}
            </span>
            <span className="shrink-0">{row.result}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
