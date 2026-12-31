import { redirect } from "next/navigation";
import { BarChart3, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getToday } from "@/lib/today";
import CircleTabs from "../circle-tabs";
import StatsContent from "./stats-content";
import WorkoutSearch from "./workout-search";

export default async function ExtrasPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const { view: requestedView } = await searchParams;
  const view = requestedView === "search" ? "search" : "stats";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <div className="flex flex-col gap-5">
      <CircleTabs
        active={view}
        items={[
          {
            key: "stats",
            label: "Statistics",
            icon: BarChart3,
            href: "/dashboard/extras?view=stats",
          },
          { key: "search", label: "Search", icon: Search, href: "/dashboard/extras?view=search" },
        ]}
      />

      {view === "stats" ? <StatsContent userId={user.id} /> : <ExtrasSearch />}
    </div>
  );
}

async function ExtrasSearch() {
  const supabase = await createClient();
  const today = await getToday();

  // Row level security limits this to the athlete's own workouts.
  const { data: workouts } = await supabase
    .from("workouts")
    .select("id, title, workout_date")
    .order("workout_date", { ascending: false });

  return (
    <div>
      <h1 className="font-display mb-4 text-3xl tracking-wide text-cream">SEARCH WORKOUTS</h1>
      <WorkoutSearch workouts={workouts ?? []} today={today} />
    </div>
  );
}
