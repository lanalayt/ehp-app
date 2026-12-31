import Link from "next/link";
import type { ComponentType } from "react";

export type CircleTabItem = {
  key: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  href: string;
};

export default function CircleTabs({
  items,
  active,
  size = "lg",
}: {
  items: CircleTabItem[];
  active: string;
  size?: "lg" | "sm";
}) {
  const circleClass = size === "sm" ? "h-14 w-14" : "h-20 w-20";
  const iconClass = size === "sm" ? "h-5 w-5" : "h-8 w-8";

  return (
    <div className={`flex ${size === "sm" ? "gap-3" : "gap-5"} overflow-x-auto pb-1`}>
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
              className={`relative flex ${circleClass} items-center justify-center overflow-hidden rounded-full border-2 bg-gradient-to-br from-stone-800 to-black transition ${
                isActive
                  ? "border-gold shadow-[0_0_20px_rgba(201,159,92,0.4)]"
                  : "border-stone-700"
              }`}
            >
              <Icon className={`${iconClass} ${isActive ? "text-gold" : "text-stone-400"}`} />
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
