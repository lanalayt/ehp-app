import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import StatsContent from "../extras/stats-content";

export default async function StatsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return <StatsContent userId={user.id} />;
}
