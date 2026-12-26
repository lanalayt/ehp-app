import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ProgramForm from "./program-form";

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("training_program")
    .eq("id", user.id)
    .single();

  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-stone-800 bg-stone-900 p-5 sm:p-8">
      <h1 className="font-display mb-1 text-3xl tracking-wide text-cream">SETTINGS</h1>
      <p className="mb-6 text-sm text-stone-400">
        Switch programs any time. Your schedule changes right away, and the sets
        you&apos;ve logged are kept.
      </p>
      <ProgramForm current={profile?.training_program ?? ""} />
    </div>
  );
}
