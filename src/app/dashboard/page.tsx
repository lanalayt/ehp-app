import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AthleteView from "./athlete-view";
import CoachView from "./coach-view";

const COACH_TAB_IDS = ["train", "built", "one_on_one", "all"];

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{
    date?: string | string[];
    tab?: string | string[];
    early?: string | string[];
    confirmEarly?: string | string[];
  }>;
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

  const params = await searchParams;

  const inAthleteMode = (await cookies()).get("view_mode")?.value === "athlete";

  if (profile?.role === "coach" && !inAthleteMode) {
    const tab = typeof params.tab === "string" && COACH_TAB_IDS.includes(params.tab)
      ? params.tab
      : "train";
    return <CoachView tab={tab} />;
  }

  return (
    <AthleteView
      userId={user.id}
      date={params.date}
      early={params.early}
      confirmEarly={params.confirmEarly}
    />
  );
}
