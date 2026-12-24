import Image from "next/image";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import LogoutButton from "./logout-button";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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
    <div className="min-h-screen bg-zinc-950">
      <header className="flex items-center justify-between border-b border-zinc-800 bg-black px-6 py-3">
        <div className="flex items-center gap-3">
          <div className="rounded-md bg-white p-1">
            <Image src="/logo.png" alt="EHP Athlete" width={28} height={28} />
          </div>
          <div>
            <p className="text-sm font-medium text-white">
              {profile?.full_name}
            </p>
            <span className="inline-block rounded-full bg-[#00AEEF]/15 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-[#00AEEF]">
              {profile?.role}
            </span>
          </div>
        </div>
        <LogoutButton />
      </header>
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
