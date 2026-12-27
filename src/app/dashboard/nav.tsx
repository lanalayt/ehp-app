"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/dashboard/schedule", label: "Schedule" },
  { href: "/dashboard/stats", label: "Stats" },
  { href: "/dashboard/settings", label: "Settings" },
];

export default function Nav() {
  const pathname = usePathname();

  return (
    <nav className="flex justify-center gap-8 border-b border-stone-800 bg-black px-6">
      {LINKS.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
          className="border-b-2 border-transparent py-3 text-sm font-medium text-stone-400 transition hover:text-cream aria-[current=page]:border-gold aria-[current=page]:text-cream"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
