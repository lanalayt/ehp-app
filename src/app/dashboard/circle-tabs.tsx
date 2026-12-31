import Link from "next/link";
import type { LucideIcon } from "lucide-react";

export type CircleTabItem = {
  key: string;
  label: string;
  icon: LucideIcon;
  href: string;
};

export default function CircleTabs({
  items,
  active,
}: {
  items: CircleTabItem[];
  active: string;
}) {
  return (
    <div className="flex gap-5 overflow-x-auto pb-1">
      {items.map((item) => {
        const isActive = item.key === active;
        const Icon = item.icon;
        return (
          <Link
            key={item.key}
            href={item.href}
            className="flex shrink-0 flex-col items-center gap-2"
          >
            <span
              className={`flex h-20 w-20 items-center justify-center rounded-full border-2 bg-gradient-to-br from-stone-800 to-black transition ${
                isActive
                  ? "border-gold shadow-[0_0_20px_rgba(201,159,92,0.4)]"
                  : "border-stone-700"
              }`}
            >
              <Icon className={`h-8 w-8 ${isActive ? "text-gold" : "text-stone-400"}`} />
            </span>
            <span
              className={`text-xs font-semibold uppercase tracking-wide ${
                isActive ? "text-gold" : "text-stone-400"
              }`}
            >
              {item.label}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
