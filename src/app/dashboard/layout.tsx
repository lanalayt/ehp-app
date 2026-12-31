import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Settings } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import CoachTabs from "./coach-tabs";
import LogoutButton from "./logout-button";
import Nav from "./nav";
import TimeZone from "./time-zone";
import ViewModeToggle from "./view-mode-toggle";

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

  const cookieStore = await cookies();
  const tz = cookieStore.get("tz")?.value;
  const isCoach = profile?.role === "coach";
  const inAthleteMode = isCoach && cookieStore.get("view_mode")?.value === "athlete";

  return (
    <div className="min-h-screen bg-stone-950">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-800 bg-black px-6 py-3">
        <div className="flex flex-wrap items-center gap-4">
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
          {isCoach && !inAthleteMode && (
            <Suspense fallback={null}>
              <CoachTabs />
            </Suspense>
          )}
        </div>
        <div className="flex items-center gap-3">
          {isCoach && <ViewModeToggle mode={inAthleteMode ? "athlete" : "coach"} />}
          <Link
            href="/dashboard/settings"
            aria-label="Settings"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-stone-700 text-stone-400 transition hover:border-gold hover:text-gold"
          >
            <Settings className="h-4 w-4" />
          </Link>
          <LogoutButton />
        </div>
      </header>
      {(!isCoach || inAthleteMode) && <Nav />}
      <TimeZone current={tz} />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
