import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AthleteView from "./athlete-view";
import CoachView from "./coach-view";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string | string[] }>;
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
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role === "coach") {
    return <CoachView userId={user.id} />;
  }

  return <AthleteView userId={user.id} date={(await searchParams).date} />;
}
