import Link from "next/link";
import { redirect } from "next/navigation";
import { Dumbbell, Pencil, Timer } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getToday } from "@/lib/today";
import DeleteWorkoutButton from "../delete-workout-button";
import LatinCross from "../latin-cross";

const OPTIONS = [
  {
    href: "/dashboard/add/workout",
    icon: Dumbbell,
    label: "Workout",
    description: "Warmup and weights for an athlete or a whole program.",
  },
  {
    href: "/dashboard/add/gospel",
    icon: LatinCross,
    label: "Daily Gospel",
    description: "Post today's devotional.",
  },
  {
    href: "/dashboard/add/conditioning",
    icon: Timer,
    label: "Conditioning",
    description: "Assign a conditioning block on its own.",
  },
];

type UpcomingWorkout = {
  id: string;
  title: string;
  workout_date: string;
  programs: { name: string; athlete_id: string | null; track: string | null };
};

export default async function AddPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (profile?.role !== "coach") redirect("/dashboard");

  const today = await getToday();

  const [{ data: athletes }, { data: workouts }] = await Promise.all([
    supabase.from("profiles").select("id, full_name").eq("role", "athlete"),
    supabase
      .from("workouts")
      .select("id, title, workout_date, programs!inner(name, athlete_id, track)")
      .gte("workout_date", today)
      .order("workout_date")
      .limit(100)
      .overrideTypes<UpcomingWorkout[], { merge: false }>(),
  ]);

  const athleteNameById = new Map((athletes ?? []).map((a) => [a.id, a.full_name]));

  return (
    <div className="flex flex-col gap-3">
      <h1 className="font-display text-3xl tracking-wide text-cream">ADD</h1>
      {OPTIONS.map(({ href, icon: Icon, label, description }) => (
        <Link
          key={href}
          href={href}
          className="flex items-center gap-4 rounded-2xl border border-stone-800 bg-stone-900 p-5 transition hover:border-gold"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold">
            <Icon className="h-5 w-5" />
          </span>
          <div>
            <p className="font-display text-xl tracking-wide text-cream">{label}</p>
            <p className="text-sm text-stone-400">{description}</p>
          </div>
        </Link>
      ))}

      <div className="mt-4 rounded-2xl border border-stone-800 bg-stone-900 p-5">
        <h2 className="font-display text-xl tracking-wide text-cream">UPCOMING WORKOUTS</h2>
        {(workouts ?? []).length === 0 ? (
          <p className="mt-2 text-sm text-stone-400">Nothing scheduled yet.</p>
        ) : (
          <ul className="mt-3 flex max-h-96 flex-col divide-y divide-stone-800 overflow-y-auto">
            {(workouts ?? []).map((w) => {
              const program = w.programs;
              return (
                <li
                  key={w.id}
                  className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <span className="min-w-0">
                    <span className="font-medium text-cream">{w.title}</span>{" "}
                    <span className="text-stone-400">
                      —{" "}
                      {program.athlete_id
                        ? athleteNameById.get(program.athlete_id) || "athlete"
                        : program.name}
                    </span>
                    <span className="block text-xs text-stone-500">{w.workout_date}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <Link
                      href={`/dashboard/workouts/${w.id}/edit`}
                      aria-label={`Edit ${w.title}`}
                      className="flex items-center gap-1.5 rounded-md border border-stone-700 px-2.5 py-1 text-xs font-medium text-stone-400 transition hover:border-gold hover:text-gold"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Link>
                    <DeleteWorkoutButton workoutId={w.id} workoutTitle={w.title} />
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
