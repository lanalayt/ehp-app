import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AthleteView from "./athlete-view";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string | string[]; view?: string | string[] }>;
}) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const params = await searchParams;

  return <AthleteView userId={user.id} date={params.date} view={params.view} />;
}
