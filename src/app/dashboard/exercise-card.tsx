"use client";

import { useState } from "react";
import { CirclePlay, Repeat, History, Video as VideoIcon } from "lucide-react";
import { formatDate } from "@/lib/dates";
import SetLogger from "./set-logger";
import HowToVideo from "./how-to-video";
import SubstituteLiftPicker from "./substitute-lift-picker";
import VideoUploader from "./video-uploader";
import type { WeightsExerciseData } from "@/lib/workout-player-data";

const actionButton =
  "flex items-center gap-1.5 rounded-full border border-stone-700 px-3 py-1.5 text-xs font-medium text-cream transition hover:border-gold hover:text-gold";

export default function ExerciseCard({
  exercise,
  unlocked,
}: {
  exercise: WeightsExerciseData;
  unlocked: boolean;
}) {
  const [showHowTo, setShowHowTo] = useState(false);
  const [showSwap, setShowSwap] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  return (
    <div>
      <h3 className="font-display text-2xl tracking-wide text-cream">{exercise.displayName}</h3>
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

      {exercise.recommendedWeight && (
        <p className="mt-1 text-sm text-gold">Recommended: {exercise.recommendedWeight} lb</p>
      )}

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
        <>
          <SetLogger
            workoutExerciseId={exercise.id}
            targetSets={exercise.targetSets}
            existingLogs={exercise.existingLogs}
            recommendedWeight={exercise.recommendedWeight}
            targetPercent={exercise.targetPercent}
          />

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
        </>
      )}
    </div>
  );
}
