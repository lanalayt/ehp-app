import type { createClient } from "@/lib/supabase/server";

const PAGE = 1000;

// Every exercise in the library, A to Z. Supabase returns at most 1,000 rows
// per request, so this keeps asking until it has them all.
export async function getAllExercises(supabase: Awaited<ReturnType<typeof createClient>>) {
  const all: { id: string; name: string }[] = [];
  for (;;) {
    const { data } = await supabase
      .from("exercises")
      .select("id, name")
      .order("name")
      .range(all.length, all.length + PAGE - 1);
    all.push(...(data ?? []));
    if (!data || data.length < PAGE) return all;
  }
}
