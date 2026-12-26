"use client";

import { useState } from "react";
import { createCoachingCode } from "./actions";

type Code = { code: string; usedBy: string | null; used: boolean };

export default function CoachingCodes({ codes }: { codes: Code[] }) {
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  async function handleCreate() {
    setCreating(true);
    setError(null);
    const result = await createCoachingCode().catch(() => ({
      error: "Couldn't create a code. Check your connection and try again.",
    }));
    setCreating(false);
    setError(result.error);
  }

  return (
    <div className="rounded-2xl border border-stone-800 bg-stone-900 p-5">
      <h2 className="font-display text-xl tracking-wide text-cream">1V1 REFERRAL CODES</h2>
      <p className="mt-1 text-sm text-stone-400">
        Send a code to an athlete to unlock 1V1 coaching. Each code works once.
      </p>
      <button
        type="button"
        onClick={handleCreate}
        disabled={creating}
        className="mt-3 rounded-md bg-gold px-4 py-2 text-sm font-semibold text-black transition hover:brightness-110 disabled:opacity-50"
      >
        {creating ? "Creating..." : "Create a code"}
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-red-400">{error}</p>}
      <ul className="mt-3 max-h-60 divide-y divide-stone-800 overflow-y-auto">
        {codes.map(({ code, used, usedBy }) => (
          <li key={code} className="flex items-center justify-between py-2 text-sm">
            <span className={`font-mono tracking-wider ${used ? "text-stone-500" : "text-cream"}`}>{code}</span>
            {used ? (
              <span className="text-stone-500">Used by {usedBy || "an athlete"}</span>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(code);
                  setCopied(code);
                }}
                className="font-medium text-gold"
              >
                {copied === code ? "Copied" : "Copy"}
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
