import { cookies, headers } from "next/headers";
import { todayIn } from "./dates";

// Today's date where the athlete is, not where the server is.
// The "tz" cookie is set by src/app/dashboard/time-zone.tsx.
export async function getToday() {
  const tz = (await cookies()).get("tz")?.value;
  const guess = (await headers()).get("x-vercel-ip-timezone") ?? undefined;
  return todayIn(tz ?? guess);
}
