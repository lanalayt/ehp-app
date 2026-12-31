"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function saveRun(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not logged in");

  const startedAt = String(formData.get("startedAt"));
  const durationSeconds = parseInt(String(formData.get("durationSeconds")), 10);
  const distanceRaw = String(formData.get("distanceMiles") || "").trim();
  const distanceMiles = distanceRaw ? parseFloat(distanceRaw) : null;

  const { error } = await supabase.from("runs").insert({
    athlete_id: user.id,
    started_at: startedAt,
    duration_seconds: durationSeconds,
    distance_miles: distanceMiles && Number.isFinite(distanceMiles) ? distanceMiles : null,
  });
  if (error) throw new Error(error.message);

  redirect("/dashboard?view=conditioning");
}
