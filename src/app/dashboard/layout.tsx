import Image from "next/image";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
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
    .select("full_name, avatar_url, role")
    .eq("id", user.id)
    .single();

  const cookieStore = await cookies();
  const tz = cookieStore.get("tz")?.value;

  return (
    <div className="min-h-screen bg-stone-950">
      <header className="flex flex-col gap-3 border-b border-stone-800 bg-black px-6 py-3">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <div />
          <Image
            src="/logo.png"
            alt="Engineering High Performance"
            width={142}
            height={38}
            className="h-auto w-28 shrink-0 justify-self-center sm:w-36"
          />
          <Link
            href="/dashboard/profile"
            aria-label="Profile"
            className="relative flex h-9 w-9 items-center justify-center justify-self-end overflow-hidden rounded-full border border-stone-700 bg-gold/15 text-sm font-semibold text-gold transition hover:border-gold"
          >
            {profile?.avatar_url ? (
              <Image src={profile.avatar_url} alt="Profile" fill className="object-cover" />
            ) : (
              (profile?.full_name?.charAt(0) || "?").toUpperCase()
            )}
          </Link>
        </div>
      </header>
      <Nav isCoach={profile?.role === "coach"} />
      <TimeZone current={tz} />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
