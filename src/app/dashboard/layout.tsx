import Image from "next/image";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import LogoutButton from "./logout-button";
import Nav from "./nav";
import TimeZone from "./time-zone";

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

  const tz = (await cookies()).get("tz")?.value;

  return (
    <div className="min-h-screen bg-stone-950">
      <header className="flex items-center justify-between border-b border-stone-800 bg-black px-6 py-3">
        <div className="flex items-center gap-3">
          <Image src="/logo.png" alt="Engineering High Performance" width={142} height={38} className="h-auto w-28 shrink-0 sm:w-36" />
          <div>
            <p className="text-sm font-medium text-cream">
              {profile?.full_name}
            </p>
            <span className="inline-block rounded-full bg-gold/15 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-gold">
              {profile?.role}
            </span>
          </div>
        </div>
        <LogoutButton />
      </header>
      {profile?.role !== "coach" && <Nav />}
      <TimeZone current={tz} />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
