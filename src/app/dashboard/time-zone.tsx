"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Tells the server which time zone the athlete is in, so "today" is their today.
export default function TimeZone({ current }: { current: string | undefined }) {
  const router = useRouter();

  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!tz || tz === current) return;
    document.cookie = `tz=${encodeURIComponent(tz)}; path=/; max-age=31536000; samesite=lax`;
    if (document.cookie.includes("tz=")) router.refresh();
  }, [current, router]);

  return null;
}
