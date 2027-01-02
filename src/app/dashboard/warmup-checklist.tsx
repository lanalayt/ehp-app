"use client";

import { useState } from "react";
import { Check, Flag } from "lucide-react";
import type { WarmupItem } from "@/lib/workout-player-data";

export default function WarmupChecklist({ items }: { items: WarmupItem[] }) {
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const allDone = items.length > 0 && items.every((item) => checked.has(item.id));

  function toggle(id: string) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div>
      <div className="flex items-center gap-2">
        <Flag className="h-5 w-5 text-gold" />
        <h1 className="font-display text-3xl tracking-wide text-cream">WARMUP</h1>
      </div>
      <ul className="mt-4 flex flex-col gap-2">
        {items.map((item) => {
          const done = checked.has(item.id);
          return (
            <li key={item.id}>
              <label
                className={`flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 transition ${
                  done ? "border-gold bg-gold/10" : "border-stone-800 bg-black"
                }`}
              >
                <input
                  type="checkbox"
                  checked={done}
                  onChange={() => toggle(item.id)}
                  className="sr-only"
                />
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                    done ? "border-gold bg-gold text-black" : "border-stone-600"
                  }`}
                >
                  {done && <Check className="h-3.5 w-3.5" />}
                </span>
                <span className={`flex flex-1 items-center justify-between gap-3 text-sm ${done ? "text-cream" : "text-stone-300"}`}>
                  {item.name}
                  {item.repsOrDistance && (
                    <span className="shrink-0 text-stone-500">{item.repsOrDistance}</span>
                  )}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      {allDone && (
        <p className="mt-4 text-sm font-semibold text-gold">
          All warmup exercises complete — hit the arrow to move on.
        </p>
      )}
    </div>
  );
}
