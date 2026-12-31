import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AvatarUploader from "../avatar-uploader";
import LogoutButton from "../logout-button";
import ProgramForm from "./program-form";

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, avatar_url, training_program")
    .eq("id", user.id)
    .single();

  const name = profile?.full_name ?? "";

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-stone-800 bg-stone-900 p-6">
        <AvatarUploader
          avatarUrl={profile?.avatar_url ?? null}
          initial={(name.charAt(0) || "?").toUpperCase()}
        />
        <p className="font-display text-2xl tracking-wide text-cream">{name}</p>
      </div>

      <div className="rounded-2xl border border-stone-800 bg-stone-900 p-5 sm:p-8">
        <h1 className="font-display mb-1 text-3xl tracking-wide text-cream">SETTINGS</h1>
        <p className="mb-6 text-sm text-stone-400">
          Switch programs any time. Your schedule changes right away, and the sets
          you&apos;ve logged are kept.
        </p>
        <ProgramForm current={profile?.training_program ?? ""} />
      </div>

      <div className="flex justify-center">
        <LogoutButton />
      </div>
    </div>
  );
}
