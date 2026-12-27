import Link from "next/link";

export const COACH_TABS = [
  { id: "train", label: "TRAIN" },
  { id: "built", label: "BUILT" },
  { id: "one_on_one", label: "1V1" },
  { id: "all", label: "ALL WORKOUTS" },
];

export default function CoachTabs({ active }: { active: string }) {
  return (
    <nav className="flex gap-6 overflow-x-auto border-b border-stone-800">
      {COACH_TABS.map(({ id, label }) => (
        <Link
          key={id}
          href={`/dashboard?tab=${id}`}
          aria-current={active === id ? "page" : undefined}
          className="whitespace-nowrap border-b-2 border-transparent py-3 text-sm font-medium text-stone-400 transition hover:text-cream aria-[current=page]:border-gold aria-[current=page]:text-cream"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
