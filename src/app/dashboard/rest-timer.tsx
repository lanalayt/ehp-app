"use client";

import { useEffect, useState } from "react";
import { Zap } from "lucide-react";

export default function RestTimer({
  seconds,
  onDone,
}: {
  seconds: number;
  onDone: () => void;
}) {
  const [remaining, setRemaining] = useState(seconds);

  useEffect(() => {
    if (remaining <= 0) {
      onDone();
      return;
    }
    const t = setTimeout(() => setRemaining((r) => r - 1), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining]);

  const progress = 1 - remaining / seconds;
  const mm = Math.floor(remaining / 60);
  const ss = remaining % 60;

  return (
    <div className="flex items-center gap-3 rounded-xl border border-gold/40 bg-gold/10 px-3 py-2.5">
      <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
        <svg className="absolute h-full w-full -rotate-90">
          <circle
            cx="24"
            cy="24"
            r="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
            className="text-stone-800"
          />
          <circle
            cx="24"
            cy="24"
            r="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={2 * Math.PI * 20}
            strokeDashoffset={2 * Math.PI * 20 * (1 - progress)}
            className="text-gold transition-[stroke-dashoffset] duration-1000 ease-linear"
          />
        </svg>
        <Zap className="h-4 w-4 text-gold" fill="currentColor" />
      </div>
      <div className="flex-1">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-stone-500">Rest</p>
        <p className="font-display text-xl tabular-nums text-cream">
          {mm}:{String(ss).padStart(2, "0")}
        </p>
      </div>
      <button
        type="button"
        onClick={onDone}
        className="shrink-0 rounded-full border border-stone-700 px-3 py-1.5 text-xs font-semibold text-stone-300 transition hover:border-gold hover:text-gold"
      >
        Skip
      </button>
    </div>
  );
}
