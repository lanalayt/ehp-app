"use client";

import { useEffect, useRef, useState } from "react";
import { Play, Square } from "lucide-react";
import { logConditioning } from "./actions";
import { inputClass } from "./assign-to-select";

type Status = "idle" | "running" | "stopped" | "manual";

function formatElapsed(totalSeconds: number) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

export default function ConditioningTimer({
  conditioningBlockId,
  timeCapMinutes,
  existingResult,
}: {
  conditioningBlockId: string;
  timeCapMinutes: number | null;
  existingResult?: string;
}) {
  const [status, setStatus] = useState<Status>(existingResult ? "manual" : "idle");
  const [elapsed, setElapsed] = useState(0);
  const [resultText, setResultText] = useState(existingResult ?? "");
  const [shareToLeaderboard, setShareToLeaderboard] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const capSeconds = timeCapMinutes ? timeCapMinutes * 60 : null;

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  function stop(finalElapsed: number) {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setElapsed(finalElapsed);
    setResultText(formatElapsed(finalElapsed));
    setStatus("stopped");
  }

  function start() {
    const startMs = Date.now();
    setElapsed(0);
    setSaved(false);
    setStatus("running");
    intervalRef.current = setInterval(() => {
      const secs = Math.round((Date.now() - startMs) / 1000);
      if (capSeconds && secs >= capSeconds) {
        stop(capSeconds);
      } else {
        setElapsed(secs);
      }
    }, 1000);
  }

  async function save(formData: FormData) {
    setSaving(true);
    await logConditioning(formData);
    setSaving(false);
    setSaved(true);
  }

  if (status === "idle") {
    return (
      <div className="mt-3 flex flex-col items-center gap-3 rounded-xl border border-stone-800 bg-black/40 p-4">
        <button
          type="button"
          onClick={start}
          className="flex h-16 w-16 items-center justify-center rounded-full bg-gold text-black shadow-[0_0_20px_rgba(201,159,92,0.4)] transition hover:brightness-110"
          aria-label="Start timer"
        >
          <Play className="h-6 w-6" fill="currentColor" />
        </button>
        <p className="text-xs text-stone-500">
          {capSeconds
            ? `Starts a timer — stops automatically at ${timeCapMinutes} min`
            : "Starts a timer — stop it when you're done"}
        </p>
        <button
          type="button"
          onClick={() => setStatus("manual")}
          className="text-xs font-medium text-stone-400 underline hover:text-gold"
        >
          I&apos;ll enter my result manually
        </button>
      </div>
    );
  }

  if (status === "running") {
    return (
      <div className="mt-3 flex flex-col items-center gap-3 rounded-xl border border-gold/40 bg-gold/5 p-4">
        <p className="font-display text-5xl tracking-wide text-cream">{formatElapsed(elapsed)}</p>
        <button
          type="button"
          onClick={() => stop(elapsed)}
          className="flex h-16 w-16 items-center justify-center rounded-full bg-gold text-black shadow-[0_0_20px_rgba(201,159,92,0.4)] transition hover:brightness-110"
          aria-label="Stop timer"
        >
          <Square className="h-6 w-6" fill="currentColor" />
        </button>
      </div>
    );
  }

  if (saved) {
    return (
      <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-stone-800 bg-black/40 p-4">
        <p className="text-sm text-stone-300">
          Saved: <span className="font-semibold text-gold">{resultText}</span>
          {shareToLeaderboard && " · on the leaderboard"}
        </p>
        <button
          type="button"
          onClick={() => setStatus(status === "stopped" ? "idle" : "manual")}
          className="text-xs font-medium text-stone-400 underline hover:text-gold"
        >
          Edit
        </button>
      </div>
    );
  }

  // status === "stopped" (timer just ran) or "manual" (typing a result directly)
  return (
    <form
      action={save}
      className="mt-3 flex flex-col gap-3 rounded-xl border border-stone-800 bg-black/40 p-4"
    >
      <input type="hidden" name="conditioningBlockId" value={conditioningBlockId} />
      <input type="hidden" name="elapsedSeconds" value={status === "stopped" ? elapsed : ""} />
      <input type="hidden" name="sharedToLeaderboard" value={shareToLeaderboard ? "true" : "false"} />

      {status === "stopped" && (
        <p className="text-center text-sm text-stone-300">
          Time: <span className="font-display text-2xl text-gold">{formatElapsed(elapsed)}</span>
        </p>
      )}

      <input
        type="text"
        name="result"
        value={resultText}
        onChange={(e) => setResultText(e.target.value)}
        placeholder='Your result (e.g. "18:42" or "14 rounds + 5 reps")'
        className={inputClass}
      />

      <label className="flex items-center gap-2 text-sm font-medium text-stone-300">
        <input
          type="checkbox"
          checked={shareToLeaderboard}
          onChange={(e) => setShareToLeaderboard(e.target.checked)}
          className="h-4 w-4 accent-gold"
        />
        Send to leaderboard
      </label>

      <button
        type="submit"
        disabled={saving || !resultText.trim()}
        className="rounded-md bg-gold px-4 py-2 text-sm font-semibold text-black transition hover:brightness-110 disabled:opacity-50"
      >
        {saving ? "Saving..." : "Save Result"}
      </button>
    </form>
  );
}
