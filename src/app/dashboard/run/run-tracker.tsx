"use client";

import { useEffect, useRef, useState } from "react";
import { Play, Square } from "lucide-react";
import { saveRun } from "./actions";
import { inputClass } from "../assign-to-select";

type Status = "idle" | "running" | "stopped";
type Sample = { t: number; d: number };

const MILE = 1;
const FIVE_K = 3.106856;
const TEN_K = 6.213712;

function haversineMiles(a: GeolocationCoordinates, b: GeolocationCoordinates) {
  const R = 3958.8;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return R * (2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)));
}

function formatElapsed(totalSeconds: number) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = Math.floor(totalSeconds % 60);
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

// "M:SS /mi" — average pace given a distance already covered.
function formatPace(seconds: number, miles: number) {
  if (!miles || miles <= 0) return null;
  const paceSeconds = seconds / miles;
  const m = Math.floor(paceSeconds / 60);
  const s = Math.round(paceSeconds % 60);
  return `${m}:${String(s).padStart(2, "0")} /mi`;
}

// Fastest time to cover `targetMiles` anywhere in the run, via a sliding
// window over the recorded (time, cumulative distance) samples. Returns
// null if the run never covered that distance.
function bestSplitSeconds(samples: Sample[], targetMiles: number) {
  const n = samples.length;
  if (n < 2) return null;
  const total = samples[n - 1].d;
  if (total < targetMiles) return null;

  let best = Infinity;
  for (let i = 0; i < n; i++) {
    const needed = samples[i].d + targetMiles;
    if (needed > total) break;
    let lo = i;
    let hi = n - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (samples[mid].d >= needed) hi = mid;
      else lo = mid + 1;
    }
    const j = lo;
    if (j === i) continue;
    const d0 = samples[j - 1].d;
    const t0 = samples[j - 1].t;
    const d1 = samples[j].d;
    const t1 = samples[j].t;
    const frac = d1 === d0 ? 0 : (needed - d0) / (d1 - d0);
    const timeAtTarget = t0 + frac * (t1 - t0);
    best = Math.min(best, timeAtTarget - samples[i].t);
  }
  return best === Infinity ? null : Math.round(best);
}

export default function RunTracker() {
  const [status, setStatus] = useState<Status>("idle");
  const [trackGps, setTrackGps] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [distanceMiles, setDistanceMiles] = useState<number | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [manualDistance, setManualDistance] = useState("");
  const [startedAt, setStartedAt] = useState<string | null>(null);
  const [splits, setSplits] = useState<{
    mile: number | null;
    fiveK: number | null;
    tenK: number | null;
  }>({ mile: null, fiveK: null, tenK: null });

  const startTimeMsRef = useRef<number | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const lastPositionRef = useRef<GeolocationCoordinates | null>(null);
  const samplesRef = useRef<Sample[]>([]);

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current);
    };
  }, []);

  function start() {
    const startMs = Date.now();
    startTimeMsRef.current = startMs;
    setStartedAt(new Date(startMs).toISOString());
    setElapsed(0);
    setDistanceMiles(trackGps ? 0 : null);
    setGpsError(null);
    lastPositionRef.current = null;
    samplesRef.current = [{ t: 0, d: 0 }];
    setSplits({ mile: null, fiveK: null, tenK: null });
    setStatus("running");

    intervalRef.current = setInterval(() => {
      setElapsed(Math.round((Date.now() - startMs) / 1000));
    }, 1000);

    if (trackGps && "geolocation" in navigator) {
      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          const last = lastPositionRef.current;
          const t = (Date.now() - startMs) / 1000;
          if (last) {
            setDistanceMiles((d) => {
              const next = (d ?? 0) + haversineMiles(last, pos.coords);
              samplesRef.current.push({ t, d: next });
              return next;
            });
          }
          lastPositionRef.current = pos.coords;
        },
        (err) => setGpsError(err.message || "Couldn't get your location."),
        { enableHighAccuracy: true }
      );
    }
  }

  function stop() {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setSplits({
      mile: bestSplitSeconds(samplesRef.current, MILE),
      fiveK: bestSplitSeconds(samplesRef.current, FIVE_K),
      tenK: bestSplitSeconds(samplesRef.current, TEN_K),
    });
    setStatus("stopped");
  }

  if (status === "idle") {
    return (
      <div className="flex flex-col items-center gap-6 rounded-2xl border border-stone-800 bg-stone-900 p-8 text-center">
        <label className="flex items-center gap-2 text-sm text-stone-300">
          <input
            type="checkbox"
            checked={trackGps}
            onChange={(e) => setTrackGps(e.target.checked)}
            className="h-4 w-4 accent-gold"
          />
          Track distance with GPS
        </label>
        <p className="max-w-xs text-xs text-stone-500">
          GPS tracking only runs while this screen stays open — it stops if you lock your
          phone or switch apps. Step count and heart rate aren&apos;t available in the web
          app yet.
        </p>
        <button
          type="button"
          onClick={start}
          className="flex h-20 w-20 items-center justify-center rounded-full bg-gold text-black shadow-[0_0_25px_rgba(201,159,92,0.4)] transition hover:brightness-110"
          aria-label="Start run"
        >
          <Play className="h-8 w-8" fill="currentColor" />
        </button>
      </div>
    );
  }

  if (status === "running") {
    const pace = distanceMiles ? formatPace(elapsed, distanceMiles) : null;
    return (
      <div className="flex flex-col items-center gap-6 rounded-2xl border border-gold/40 bg-gold/5 p-8 text-center">
        <p className="font-display text-6xl tracking-wide text-cream">{formatElapsed(elapsed)}</p>
        {trackGps && (
          <p className="text-sm text-stone-400">
            {gpsError
              ? gpsError
              : distanceMiles !== null
                ? `${distanceMiles.toFixed(2)} mi${pace ? ` · ${pace} avg` : ""}`
                : "Finding your location..."}
          </p>
        )}
        <button
          type="button"
          onClick={stop}
          className="flex h-20 w-20 items-center justify-center rounded-full bg-gold text-black shadow-[0_0_25px_rgba(201,159,92,0.4)] transition hover:brightness-110"
          aria-label="Stop run"
        >
          <Square className="h-7 w-7" fill="currentColor" />
        </button>
      </div>
    );
  }

  const finalDistance = manualDistance ? parseFloat(manualDistance) : distanceMiles;
  const avgPace = finalDistance ? formatPace(elapsed, finalDistance) : null;

  return (
    <form
      action={saveRun}
      className="flex flex-col items-center gap-5 rounded-2xl border border-stone-800 bg-stone-900 p-8 text-center"
    >
      <input type="hidden" name="startedAt" value={startedAt ?? ""} />
      <input type="hidden" name="durationSeconds" value={elapsed} />
      <input type="hidden" name="fastestMileSeconds" value={splits.mile ?? ""} />
      <input type="hidden" name="fastest5kSeconds" value={splits.fiveK ?? ""} />
      <input type="hidden" name="fastest10kSeconds" value={splits.tenK ?? ""} />
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-gold">Time</p>
        <p className="font-display text-5xl tracking-wide text-cream">{formatElapsed(elapsed)}</p>
      </div>
      <div className="w-full max-w-xs">
        <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-400">
          Distance (miles)
        </label>
        <input
          type="number"
          step="0.01"
          min="0"
          name="distanceMiles"
          value={manualDistance || (distanceMiles !== null ? distanceMiles.toFixed(2) : "")}
          onChange={(e) => setManualDistance(e.target.value)}
          placeholder="Optional"
          className={`${inputClass} w-full text-center`}
        />
      </div>
      {avgPace && <p className="text-sm text-stone-400">Avg pace: {avgPace}</p>}
      {(splits.mile || splits.fiveK || splits.tenK) && (
        <div className="flex gap-4 text-xs text-stone-400">
          {splits.mile && <span>Fastest mile: {formatElapsed(splits.mile)}</span>}
          {splits.fiveK && <span>Fastest 5K: {formatElapsed(splits.fiveK)}</span>}
          {splits.tenK && <span>Fastest 10K: {formatElapsed(splits.tenK)}</span>}
        </div>
      )}
      <button
        type="submit"
        className="w-full max-w-xs rounded-full bg-gold px-6 py-3 text-sm font-semibold text-black transition hover:brightness-110"
      >
        Save Run
      </button>
    </form>
  );
}
