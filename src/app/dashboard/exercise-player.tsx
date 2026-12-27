"use client";

import { useState } from "react";
import { Check, History, Repeat, Video as VideoIcon } from "lucide-react";
import { formatDate } from "@/lib/dates";
import { logSets } from "./actions";
import RestTimer from "./rest-timer";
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
  const [showSwap, setShowSwap] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loggedSets, setLoggedSets] = useState(exercise.existingLogs);

  function logByNumber(n: number) {
    return loggedSets.find((l) => l.set_number === n);
  }

  async function handleSave(formData: FormData) {
    setSaving(true);
    await logSets(formData);
    setSaving(false);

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
      <h3 className="font-display text-3xl tracking-wide text-cream">{exercise.displayName}</h3>
      {exercise.wasSubstituted && (
        <p className="text-xs text-stone-500">Swapped from {exercise.originalName}</p>
      )}
      <p className="mt-1 text-sm text-stone-400">
        {exercise.targetSets} sets × {exercise.targetReps}
        {exercise.targetWeight ? ` @ ${exercise.targetWeight}` : ""}
        {exercise.targetPercent ? ` @ ${exercise.targetPercent}%` : ""}
      </p>

      {exercise.bestMax > 0 && (
        <p className="mt-1 text-sm text-stone-300">
          Est. 1 Rep Max: <span className="font-semibold text-gold">{Math.round(exercise.bestMax)} lb</span>
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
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
          {resting ? (
            <RestTimer
              seconds={exercise.restSeconds ?? 60}
              onDone={() => {
                setResting(false);
                setActiveSet((n) => n + 1);
              }}
            />
          ) : (
            <div className="flex flex-col gap-2">
              {Array.from({ length: exercise.targetSets }, (_, i) => i + 1).map((setNum) => {
                const log = logByNumber(setNum);
                const isActive = setNum === activeSet && !log;
                const isPast = setNum < activeSet || Boolean(log);

                if (isActive) {
                  return (
                    <form
                      key={setNum}
                      action={handleSave}
                      className="flex items-center gap-2 rounded-xl border border-gold bg-gold/10 p-3"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gold text-sm font-bold text-black">
                        {setNum}
                      </span>
                      {exercise.targetPercent && (
                        <span className="shrink-0 rounded-full bg-black px-2 py-1 text-xs font-semibold text-gold">
                          {exercise.targetPercent}%
                        </span>
                      )}
                      <input
                        type="number"
                        name={`reps-${setNum}`}
                        placeholder="reps"
                        autoFocus
                        className="w-16 rounded-full border border-stone-700 bg-black px-3 py-1.5 text-sm text-cream outline-none placeholder:text-stone-600 focus:border-gold"
                      />
                      <input
                        type="number"
                        step="0.5"
                        name={`weight-${setNum}`}
                        placeholder={
                          exercise.recommendedWeight ? String(exercise.recommendedWeight) : "weight"
                        }
                        className="w-24 rounded-full border border-stone-700 bg-black px-3 py-1.5 text-sm text-cream outline-none placeholder:text-stone-600 focus:border-gold"
                      />
                      <button
                        type="submit"
                        disabled={saving}
                        className="ml-auto rounded-full bg-gold px-4 py-1.5 text-sm font-semibold text-black transition hover:brightness-110 disabled:opacity-50"
                      >
                        {saving ? "..." : "Log it"}
                      </button>
                    </form>
                  );
                }

                return (
                  <div
                    key={setNum}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 ${
                      isPast
                        ? "border-stone-800 bg-stone-900/50"
                        : "border-stone-800 bg-transparent opacity-60"
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-sm font-semibold ${
                        log ? "border-gold bg-gold text-black" : "border-stone-700 text-stone-500"
                      }`}
                    >
                      {setNum}
                    </span>
                    {exercise.targetPercent && (
                      <span className="rounded-full bg-stone-800 px-2 py-1 text-xs font-semibold text-gold">
                        {exercise.targetPercent}%
                      </span>
                    )}
                    <span className="text-sm text-stone-400">
                      {log
                        ? `${log.reps_completed ?? "–"} reps × ${log.weight_used ?? "–"} lb`
                        : `Target: ${exercise.targetReps}${
                            exercise.targetWeight ? ` @ ${exercise.targetWeight}` : ""
                          }`}
                    </span>
                    {log && <Check className="ml-auto h-4 w-4 shrink-0 text-gold" />}
                  </div>
                );
              })}

              {allDone && (
                <p className="mt-1 text-center text-sm font-semibold text-gold">
                  All sets logged — nice work.
                </p>
              )}
            </div>
          )}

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
