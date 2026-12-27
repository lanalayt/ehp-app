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
    <div className="flex flex-col items-center gap-4 py-8">
      <div className="relative flex h-40 w-40 items-center justify-center">
        <svg className="absolute h-full w-full -rotate-90">
          <circle
            cx="80"
            cy="80"
            r="70"
            fill="none"
            stroke="currentColor"
            strokeWidth="6"
            className="text-stone-800"
          />
          <circle
            cx="80"
            cy="80"
            r="70"
            fill="none"
            stroke="currentColor"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={2 * Math.PI * 70}
            strokeDashoffset={2 * Math.PI * 70 * (1 - progress)}
            className="text-gold transition-[stroke-dashoffset] duration-1000 ease-linear"
          />
        </svg>
        <div className="flex flex-col items-center">
          <Zap className="h-5 w-5 text-gold" fill="currentColor" />
          <p className="font-display text-5xl tabular-nums text-cream">
            {mm}:{String(ss).padStart(2, "0")}
          </p>
        </div>
      </div>
      <p className="text-xs font-semibold uppercase tracking-widest text-stone-500">Rest</p>
      <button
        type="button"
        onClick={onDone}
        className="text-sm font-medium text-stone-400 underline hover:text-gold"
      >
        Skip rest
      </button>
    </div>
  );
}
