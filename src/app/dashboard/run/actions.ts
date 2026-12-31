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

  const intOrNull = (key: string) => {
    const raw = String(formData.get(key) || "").trim();
    const n = raw ? parseInt(raw, 10) : NaN;
    return Number.isFinite(n) ? n : null;
  };

  const { error } = await supabase.from("runs").insert({
    athlete_id: user.id,
    started_at: startedAt,
    duration_seconds: durationSeconds,
    distance_miles: distanceMiles && Number.isFinite(distanceMiles) ? distanceMiles : null,
    fastest_mile_seconds: intOrNull("fastestMileSeconds"),
    fastest_5k_seconds: intOrNull("fastest5kSeconds"),
    fastest_10k_seconds: intOrNull("fastest10kSeconds"),
  });
  if (error) throw new Error(error.message);

  redirect("/dashboard?view=conditioning");
}
