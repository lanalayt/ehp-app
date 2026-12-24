import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import LogoutButton from "./logout-button";

export default async function DashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .single();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-white px-6">
      <h1 className="text-2xl font-bold text-black">
        Welcome, {profile?.full_name || user.email}
      </h1>
      <p className="text-zinc-600">
        You&apos;re logged in as{" "}
        <span className="font-semibold text-[#00AEEF]">
          {profile?.role}
        </span>
        .
      </p>
      <LogoutButton />
    </div>
  );
}
