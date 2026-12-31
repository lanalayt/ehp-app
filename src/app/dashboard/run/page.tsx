import Link from "next/link";
import { redirect } from "next/navigation";
import { X } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import RunTracker from "./run-tracker";

export default async function RunPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl tracking-wide text-cream">START A RUN</h1>
        <Link
          href="/dashboard?view=conditioning"
          aria-label="Exit"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-stone-700 text-stone-400 transition hover:border-gold hover:text-gold"
        >
          <X className="h-4 w-4" />
        </Link>
      </div>
      <RunTracker />
    </div>
  );
}
