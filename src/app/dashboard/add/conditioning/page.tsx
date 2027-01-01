import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAllExercises } from "@/lib/exercise-list";
import { trainingProgramName } from "@/lib/training-programs";
import ConditioningForm from "../../conditioning-form";

export default async function AddConditioningPage() {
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

  const { data: athletes } = await supabase
    .from("profiles")
    .select("id, full_name, training_program")
    .eq("role", "athlete");

  const athleteOptions = (athletes ?? []).map((a) => ({
    id: a.id,
    full_name: a.full_name,
    training_program: trainingProgramName(a.training_program),
  }));

  const exerciseNames = (await getAllExercises(supabase)).map((e) => e.name);

  return <ConditioningForm athletes={athleteOptions} exercises={exerciseNames} />;
}
