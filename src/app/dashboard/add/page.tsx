import Link from "next/link";
import { redirect } from "next/navigation";
import { Dumbbell, Timer } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import LatinCross from "../latin-cross";

const OPTIONS = [
  {
    href: "/dashboard/add/workout",
    icon: Dumbbell,
    label: "Workout",
    description: "Warmup and weights for an athlete or a whole program.",
  },
  {
    href: "/dashboard/add/gospel",
    icon: LatinCross,
    label: "Daily Gospel",
    description: "Post today's devotional.",
  },
  {
    href: "/dashboard/add/conditioning",
    icon: Timer,
    label: "Conditioning",
    description: "Assign a conditioning block on its own.",
  },
];

export default async function AddPage() {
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

  return (
    <div className="flex flex-col gap-3">
      <h1 className="font-display text-3xl tracking-wide text-cream">ADD</h1>
      {OPTIONS.map(({ href, icon: Icon, label, description }) => (
        <Link
          key={href}
          href={href}
          className="flex items-center gap-4 rounded-2xl border border-stone-800 bg-stone-900 p-5 transition hover:border-gold"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold">
            <Icon className="h-5 w-5" />
          </span>
          <div>
            <p className="font-display text-xl tracking-wide text-cream">{label}</p>
            <p className="text-sm text-stone-400">{description}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}
