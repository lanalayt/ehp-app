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
  fit = false,
}: {
  items: CircleTabItem[];
  active: string;
  size?: "lg" | "sm";
  // Divides the full width evenly among all items (wrapping labels onto two
  // lines if needed) instead of scrolling — for a short, fixed-length row
  // that must always fit on a phone screen without horizontal scroll.
  fit?: boolean;
}) {
  const circleClass = fit ? "h-16 w-16" : size === "sm" ? "h-14 w-14" : "h-20 w-20";
  const iconClass = fit ? "h-6 w-6" : size === "sm" ? "h-5 w-5" : "h-8 w-8";

  return (
    <div
      className={
        fit
          ? "grid gap-1"
          : `flex ${size === "sm" ? "gap-3" : "gap-5"} overflow-x-auto pb-1`
      }
      style={fit ? { gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` } : undefined}
    >
      {items.map((item) => {
        const isActive = item.key === active;
        const Icon = item.icon;
        return (
          <Link
            key={item.key}
            href={item.href}
            className={`flex flex-col items-center gap-1.5 ${fit ? "min-w-0" : "shrink-0"}`}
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
              className={`text-center font-semibold uppercase tracking-wide ${
                fit ? "text-[9px] leading-tight" : "text-xs whitespace-nowrap"
              } ${isActive ? "text-gold" : "text-stone-400"}`}
            >
              {item.label}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
