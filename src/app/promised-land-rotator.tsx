"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

const BLOCKS = [
  { file: "foundation", label: "I · Foundation" },
  { file: "fortress", label: "II · Fortress" },
  { file: "conquest", label: "III · Conquest" },
  { file: "valor", label: "IV · Valor" },
  { file: "harvest", label: "V · Harvest" },
  { file: "might", label: "VI · Might" },
  { file: "kingdom", label: "VII · Kingdom" },
  { file: "standard", label: "VIII · Standard" },
];

export default function PromisedLandRotator() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const t = setInterval(() => {
      setIndex((i) => (i + 1) % BLOCKS.length);
    }, 4000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="relative aspect-[1206/1320] w-full overflow-hidden rounded-2xl border border-stone-800 bg-stone-950">
      {BLOCKS.map((block, i) => (
        <Image
          key={block.file}
          src={`/promised-land/${block.file}-v2.jpg`}
          alt={block.label}
          fill
          sizes="(max-width: 768px) 100vw, 400px"
          className={`object-cover transition-opacity duration-700 ${
            i === index ? "opacity-100" : "opacity-0"
          }`}
          priority={i === 0}
        />
      ))}
      <div className="pointer-events-none absolute bottom-0 flex w-full justify-center gap-1.5 p-3">
        {BLOCKS.map((block, i) => (
          <span
            key={block.file}
            className={`h-1.5 rounded-full transition-all duration-500 ${
              i === index ? "w-4 bg-gold" : "w-1.5 bg-stone-600"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
