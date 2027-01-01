import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getToday } from "@/lib/today";
import DevotionalForm from "../../devotional-form";

export default async function AddGospelPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (profile?.role !== "coach") redirect("/dashboard");

  const today = await getToday();
  const { data: todaysDevotional } = await supabase
    .from("devotionals")
    .select("title, body")
    .eq("devotional_date", today)
    .maybeSingle();

  return (
    <DevotionalForm
      today={today}
      existingTitle={todaysDevotional?.title ?? ""}
      existingBody={todaysDevotional?.body ?? ""}
    />
  );
}
