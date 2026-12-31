import { redirect } from "next/navigation";
import { Dumbbell, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getAllExercises } from "@/lib/exercise-list";
import { getToday } from "@/lib/today";
import CircleTabs from "../circle-tabs";
import ExerciseLibraryBrowser, { type LibraryExerciseRow } from "./exercise-library-browser";
import WorkoutSearch from "./workout-search";

export default async function ExtrasPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const { view: requestedView } = await searchParams;
  const view = requestedView === "library" ? "library" : "search";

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
          { key: "search", label: "Search", icon: Search, href: "/dashboard/extras?view=search" },
          {
            key: "library",
            label: "Exercise Library",
            icon: Dumbbell,
            href: "/dashboard/extras?view=library",
          },
        ]}
      />

      {view === "library" ? <ExtrasExerciseLibrary /> : <ExtrasSearch />}
    </div>
  );
}

async function ExtrasExerciseLibrary() {
  const supabase = await createClient();
  const exerciseRows = await getAllExercises(supabase);

  const { data: howToVideos } = await supabase
    .from("exercises")
    .select("id, youtube_video_id")
    .not("youtube_video_id", "is", null);
  const howToVideoById = new Map<string, string>(
    (howToVideos ?? []).map((e) => [e.id, e.youtube_video_id])
  );

  const { data: exerciseDetails } = await supabase
    .from("exercises")
    .select("id, category, equipment")
    .not("category", "is", null);
  const detailsById = new Map<string, { category: string | null; equipment: string | null }>(
    (exerciseDetails ?? []).map((e) => [e.id, e])
  );

  const exercises: LibraryExerciseRow[] = exerciseRows.map((e) => ({
    id: e.id,
    name: e.name,
    category: detailsById.get(e.id)?.category ?? null,
    equipment: detailsById.get(e.id)?.equipment ?? null,
    videoId: howToVideoById.get(e.id) ?? null,
  }));

  return (
    <div>
      <h1 className="font-display mb-1 text-3xl tracking-wide text-cream">EXERCISE LIBRARY</h1>
      <p className="mb-4 text-sm text-stone-400">
        Every lift in the library, with a how-to video where there is one.
      </p>
      <ExerciseLibraryBrowser exercises={exercises} />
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
