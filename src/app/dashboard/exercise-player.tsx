"use client";

import { useState } from "react";
import { Check, CirclePlay, Dumbbell, History, Repeat, Video as VideoIcon } from "lucide-react";
import { formatDate } from "@/lib/dates";
import { roundToNearest } from "@/lib/one-rep-max";
import { logSets } from "./actions";
import RestTimer from "./rest-timer";
import HowToVideo from "./how-to-video";
import SubstituteLiftPicker from "./substitute-lift-picker";
import VideoUploader from "./video-uploader";
import type { WeightsExerciseData } from "@/lib/workout-player-data";

const actionButton =
  "flex items-center gap-1.5 rounded-full border border-stone-700 px-3 py-1.5 text-xs font-medium text-cream transition hover:border-gold hover:text-gold";

export default function ExercisePlayer({
  exercise,
  unlocked,
}: {
  exercise: WeightsExerciseData;
  unlocked: boolean;
}) {
  const completed = new Set(exercise.existingLogs.map((l) => l.set_number));
  const firstOpen =
    Array.from({ length: exercise.targetSets }, (_, i) => i + 1).find((n) => !completed.has(n)) ??
    exercise.targetSets;

  const [activeSet, setActiveSet] = useState(firstOpen);
  const [resting, setResting] = useState(false);
  const [showHowTo, setShowHowTo] = useState(false);
  const [showSwap, setShowSwap] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [loggedSets, setLoggedSets] = useState(exercise.existingLogs);
  const [weightOverride, setWeightOverride] = useState<number | "" | null>(null);
  const [repsOverride, setRepsOverride] = useState<number | "" | null>(null);
  const [lastActiveSet, setLastActiveSet] = useState(activeSet);

  // Reset the per-set overrides when the active set changes, instead of a
  // useEffect — this is the render-time reset React recommends for "state
  // that depends on a prop," avoiding an extra render pass.
  if (activeSet !== lastActiveSet) {
    setLastActiveSet(activeSet);
    setWeightOverride(null);
    setRepsOverride(null);
  }

  function logByNumber(n: number) {
    return loggedSets.find((l) => l.set_number === n);
  }

  // Per-set target (reps/weight/% of max) when the coach programmed each set
  // individually; falls back to the exercise's single legacy target for
  // older workouts that don't have setTargets.
  function targetForSet(setNum: number) {
    const set = exercise.setTargets?.[setNum - 1];
    const percent = set?.percent ? parseFloat(set.percent) : set ? null : exercise.targetPercent;
    const recommendedWeight =
      percent && exercise.bestMax > 0
        ? roundToNearest((exercise.bestMax * percent) / 100, 5)
        : set
          ? null
          : exercise.recommendedWeight;
    return {
      reps: set?.reps || (set ? "" : exercise.targetReps),
      weight: set?.weight || (set ? "" : exercise.targetWeight),
      percent,
      recommendedWeight,
    };
  }

  const activeTarget = targetForSet(activeSet);

  const defaultWeight =
    exercise.lastSessionSets[activeSet]?.weight ?? activeTarget.recommendedWeight ?? null;
  const weightValue = weightOverride !== null ? weightOverride : (defaultWeight ?? "");

  const targetRepsNumber = parseInt(activeTarget.reps, 10);
  const defaultReps =
    exercise.lastSessionSets[activeSet]?.reps ?? (Number.isNaN(targetRepsNumber) ? null : targetRepsNumber);
  const repsValue = repsOverride !== null ? repsOverride : (defaultReps ?? "");

  function adjustWeight(delta: number) {
    setWeightOverride((w) => {
      const base = typeof w === "number" ? w : w === "" ? 0 : (defaultWeight ?? 0);
      return Math.max(0, base + delta);
    });
  }

  async function handleSave(formData: FormData) {
    setSaving(true);
    setSaveFailed(false);
    try {
      await logSets(formData);
    } catch {
      // Leave the set open so the athlete can try again.
      setSaveFailed(true);
      return;
    } finally {
      setSaving(false);
    }

    const reps = formData.get(`reps-${activeSet}`);
    const weight = formData.get(`weight-${activeSet}`);
    setLoggedSets((prev) => [
      ...prev.filter((l) => l.set_number !== activeSet),
      {
        set_number: activeSet,
        reps_completed: reps ? parseInt(String(reps), 10) : null,
        weight_used: weight ? parseFloat(String(weight)) : null,
      },
    ]);

    if (activeSet < exercise.targetSets) {
      if (exercise.restSeconds) {
        setResting(true);
      } else {
        setActiveSet((n) => n + 1);
      }
    }
  }

  const allDone = activeSet >= exercise.targetSets && logByNumber(exercise.targetSets);

  return (
    <div>
      <div className="flex items-start gap-3">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-stone-700 bg-stone-900">
          <Dumbbell className="h-6 w-6 text-stone-500" />
        </div>
        <div>
          <h3 className="font-display text-3xl tracking-wide text-cream">
            {exercise.displayLabel && (
              <span className="mr-2 text-gold">{exercise.displayLabel}.</span>
            )}
            {exercise.displayName}
          </h3>
          {exercise.wasSubstituted && (
            <p className="text-xs text-stone-500">Swapped from {exercise.originalName}</p>
          )}
          {exercise.setTargets ? (
            <p className="mt-1 text-sm text-stone-400">
              {exercise.setTargets.length} sets —{" "}
              {exercise.setTargets
                .map(
                  (s) =>
                    `${s.reps || "–"}${s.weight ? ` @ ${s.weight}` : ""}${s.percent ? ` @ ${s.percent}%` : ""}`
                )
                .join(", ")}
            </p>
          ) : (
            <p className="mt-1 text-sm text-stone-400">
              {exercise.targetSets} sets × {exercise.targetReps}
              {exercise.targetWeight ? ` @ ${exercise.targetWeight}` : ""}
              {exercise.targetPercent ? ` @ ${exercise.targetPercent}%` : ""}
            </p>
          )}
          {(exercise.maxWeight > 0 || exercise.bestMax > 0) && (
            <p className="mt-1 text-sm text-stone-300">
              {exercise.maxWeight > 0 && (
                <>
                  Max Weight: <span className="font-semibold text-gold">{Math.round(exercise.maxWeight)} lb</span>
                  {exercise.bestMax > 0 ? " · " : ""}
                </>
              )}
              {exercise.bestMax > 0 && (
                <>
                  Est. 1 Rep Max:{" "}
                  <span className="font-semibold text-gold">{Math.round(exercise.bestMax)} lb</span>
                </>
              )}
            </p>
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {exercise.howToVideoId && (
          <button
            type="button"
            onClick={() => setShowHowTo((s) => !s)}
            aria-expanded={showHowTo}
            className={actionButton}
          >
            <CirclePlay className="h-3.5 w-3.5" />
            {showHowTo ? "Hide video" : "How to"}
          </button>
        )}
        {exercise.substituteChoices.length > 0 && (
          <button type="button" onClick={() => setShowSwap((s) => !s)} className={actionButton}>
            <Repeat className="h-3.5 w-3.5" />
            Swap
          </button>
        )}
        {exercise.recentSessions.length > 0 && (
          <button type="button" onClick={() => setShowHistory((s) => !s)} className={actionButton}>
            <History className="h-3.5 w-3.5" />
            History
          </button>
        )}
      </div>

      {showHowTo && exercise.howToVideoId && (
        <HowToVideo videoId={exercise.howToVideoId} liftName={exercise.displayName} />
      )}

      {showSwap && exercise.substituteChoices.length > 0 && (
        <SubstituteLiftPicker
          workoutExerciseId={exercise.id}
          originalName={exercise.originalName}
          options={exercise.substituteChoices}
          currentSubstituteId={exercise.substitutedExerciseId}
        />
      )}

      {showHistory && (
        <ul className="mt-2 flex flex-col gap-1 rounded-lg border border-stone-800 bg-black p-3 text-xs text-stone-400">
          {exercise.recentSessions.map((s, i) => (
            <li key={i}>
              {formatDate(s.date, { month: "short", day: "numeric" })} — {s.weight} lb × {s.reps}
            </li>
          ))}
        </ul>
      )}

      {unlocked && (
        <div className="mt-5">
          <div className="flex flex-col gap-1.5">
            {resting && (
              <RestTimer
                seconds={exercise.restSeconds ?? 60}
                onDone={() => {
                  setResting(false);
                  setActiveSet((n) => n + 1);
                }}
              />
            )}

            <div className="grid grid-cols-[2rem_1fr_1fr_1fr] items-center gap-2 px-1 text-[10px] font-semibold uppercase tracking-wide text-stone-500">
                <span />
                <span className="text-center">Effort</span>
                <span className="text-center">{exercise.isTimed ? "Time" : "Reps"}</span>
                <span className="text-center">Weight</span>
              </div>

              {Array.from({ length: exercise.targetSets }, (_, i) => i + 1).map((setNum) => {
                const lastSet = exercise.lastSessionSets[setNum];
                const log = logByNumber(setNum);
                const isActive = setNum === activeSet && !log;
                const isPast = setNum < activeSet || Boolean(log);

                const numberBadge = (
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-sm font-semibold ${
                      log
                        ? "border-gold bg-gold text-black"
                        : isActive
                          ? "border-gold bg-gold text-black"
                          : "border-stone-700 text-stone-500"
                    }`}
                  >
                    {log ? <Check className="h-3.5 w-3.5" /> : setNum}
                  </span>
                );

                if (isActive) {
                  return (
                    <form
                      key={setNum}
                      action={handleSave}
                      className="grid grid-cols-[2rem_1fr_1fr_1fr] items-center gap-2 rounded-xl border border-gold bg-gold/10 p-2"
                    >
                      <input type="hidden" name="workoutExerciseId" value={exercise.id} />
                      <input type="hidden" name="setCount" value={exercise.targetSets} />
                      {numberBadge}
                      <span className="rounded-md bg-black px-1.5 py-1 text-center text-xs font-semibold text-gold">
                        {activeTarget.percent ? `${activeTarget.percent}%` : "–"}
                      </span>
                      <input
                        type="number"
                        name={`reps-${setNum}`}
                        value={repsValue}
                        onChange={(e) =>
                          setRepsOverride(e.target.value === "" ? "" : parseInt(e.target.value, 10))
                        }
                        onFocus={(e) => e.target.select()}
                        placeholder={exercise.isTimed ? "sec" : "reps"}
                        autoFocus
                        className="w-full min-w-0 rounded-md border border-stone-700 bg-black px-2 py-1 text-center text-sm text-cream outline-none placeholder:text-stone-600 focus:border-gold"
                      />
                      <input
                        type="number"
                        step="0.5"
                        name={`weight-${setNum}`}
                        value={weightValue}
                        onChange={(e) =>
                          setWeightOverride(e.target.value === "" ? "" : parseFloat(e.target.value))
                        }
                        onFocus={(e) => e.target.select()}
                        placeholder={
                          lastSet
                            ? String(lastSet.weight)
                            : activeTarget.recommendedWeight
                              ? String(activeTarget.recommendedWeight)
                              : activeTarget.weight || "weight"
                        }
                        className="w-full min-w-0 rounded-md border border-stone-700 bg-black px-2 py-1 text-center text-sm text-cream outline-none placeholder:text-stone-600 focus:border-gold"
                      />
                      <div className="col-span-4 flex items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => adjustWeight(-5)}
                          aria-label="Decrease weight by 5"
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-stone-700 text-lg font-semibold text-cream transition hover:border-gold hover:text-gold"
                        >
                          –
                        </button>
                        <span className="text-[11px] uppercase tracking-wide text-stone-500">
                          adjust weight
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustWeight(5)}
                          aria-label="Increase weight by 5"
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-stone-700 text-lg font-semibold text-cream transition hover:border-gold hover:text-gold"
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="submit"
                        disabled={saving}
                        className="col-span-4 mt-1 rounded-full bg-gold px-4 py-1.5 text-sm font-semibold text-black transition hover:brightness-110 disabled:opacity-50"
                      >
                        {saving ? "..." : "Log it"}
                      </button>
                      {saveFailed && (
                        <p role="alert" className="col-span-4 text-center text-xs text-red-400">
                          Couldn&apos;t save that set. Please try again.
                        </p>
                      )}
                    </form>
                  );
                }

                const rowTarget = targetForSet(setNum);

                return (
                  <div
                    key={setNum}
                    className={`grid grid-cols-[2rem_1fr_1fr_1fr] items-center gap-2 rounded-xl border px-2 py-2 ${
                      isPast
                        ? "border-stone-800 bg-stone-900/50"
                        : "border-stone-800 bg-transparent opacity-60"
                    }`}
                  >
                    {numberBadge}
                    <span className="text-center text-xs font-medium text-gold">
                      {rowTarget.percent ? `${rowTarget.percent}%` : "–"}
                    </span>
                    <span className="text-center text-sm text-stone-300">
                      {log
                        ? `${log.reps_completed ?? "–"}${exercise.isTimed && log.reps_completed ? "s" : ""}`
                        : (lastSet?.reps ?? rowTarget.reps)}
                    </span>
                    <span className="text-center text-sm text-stone-300">
                      {log
                        ? (log.weight_used ?? "–")
                        : (lastSet?.weight ??
                          rowTarget.recommendedWeight ??
                          rowTarget.weight ??
                          "–")}
                    </span>
                  </div>
                );
              })}

              {allDone && (
                <p className="mt-1 text-center text-sm font-semibold text-gold">
                  All sets logged — nice work.
                </p>
              )}
          </div>

          <div className="mt-4 border-t border-stone-800 pt-4">
            <p className="flex items-center gap-1.5 text-sm font-medium text-stone-300">
              <VideoIcon className="h-3.5 w-3.5" />
              Upload a lift video
            </p>
            <VideoUploader workoutExerciseId={exercise.id} />
            {exercise.video && (
              <p className="mt-2 text-sm text-stone-400">
                Video uploaded.{" "}
                {exercise.video.coachFeedback ? (
                  <span className="block text-cream">
                    Coach feedback: {exercise.video.coachFeedback}
                  </span>
                ) : (
                  "Waiting on coach feedback."
                )}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
