"use client";

import { useEffect, useRef, useState } from "react";
import { Play, Square } from "lucide-react";
import { saveRun } from "./actions";
import { inputClass } from "../assign-to-select";

type Status = "idle" | "running" | "stopped";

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
  const s = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

export default function RunTracker() {
  const [status, setStatus] = useState<Status>("idle");
  const [trackGps, setTrackGps] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [distanceMiles, setDistanceMiles] = useState<number | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [manualDistance, setManualDistance] = useState("");
  const [startedAt, setStartedAt] = useState<string | null>(null);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const lastPositionRef = useRef<GeolocationCoordinates | null>(null);

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current);
    };
  }, []);

  function start() {
    setStartedAt(new Date().toISOString());
    setElapsed(0);
    setDistanceMiles(trackGps ? 0 : null);
    setGpsError(null);
    lastPositionRef.current = null;
    setStatus("running");

    intervalRef.current = setInterval(() => setElapsed((e) => e + 1), 1000);

    if (trackGps && "geolocation" in navigator) {
      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          const last = lastPositionRef.current;
          if (last) {
            setDistanceMiles((d) => (d ?? 0) + haversineMiles(last, pos.coords));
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
    return (
      <div className="flex flex-col items-center gap-6 rounded-2xl border border-gold/40 bg-gold/5 p-8 text-center">
        <p className="font-display text-6xl tracking-wide text-cream">{formatElapsed(elapsed)}</p>
        {trackGps && (
          <p className="text-sm text-stone-400">
            {gpsError
              ? gpsError
              : distanceMiles !== null
                ? `${distanceMiles.toFixed(2)} mi`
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

  return (
    <form
      action={saveRun}
      className="flex flex-col items-center gap-5 rounded-2xl border border-stone-800 bg-stone-900 p-8 text-center"
    >
      <input type="hidden" name="startedAt" value={startedAt ?? ""} />
      <input type="hidden" name="durationSeconds" value={elapsed} />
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
      <button
        type="submit"
        className="w-full max-w-xs rounded-full bg-gold px-6 py-3 text-sm font-semibold text-black transition hover:brightness-110"
      >
        Save Run
      </button>
    </form>
  );
}
