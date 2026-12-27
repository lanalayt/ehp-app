"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

export const COACH_TABS = [
  { id: "train", label: "TRAIN" },
  { id: "built", label: "BUILT" },
  { id: "one_on_one", label: "1V1" },
  { id: "all", label: "ALL WORKOUTS" },
];

export default function CoachTabs() {
  const searchParams = useSearchParams();
  const active = searchParams.get("tab") || "train";

  return (
    <nav className="flex flex-wrap gap-2">
      {COACH_TABS.map(({ id, label }) => {
        const isActive = active === id;
        return (
          <Link
            key={id}
            href={`/dashboard?tab=${id}`}
            className={`whitespace-nowrap rounded-full border px-4 py-1.5 text-xs font-bold tracking-wide transition ${
              isActive
                ? "border-gold bg-gold text-black shadow-[0_0_14px_rgba(201,159,92,0.55)]"
                : "border-stone-700 text-stone-400 hover:border-gold hover:text-gold"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
