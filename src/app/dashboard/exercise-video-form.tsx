"use client";

import { useState } from "react";
import { setExerciseVideo } from "./actions";
import { inputClass } from "./assign-to-select";
import HowToVideo from "./how-to-video";

export default function ExerciseVideoForm({
  exerciseId,
  exerciseName,
  videoId,
}: {
  exerciseId: string;
  exerciseName: string;
  videoId: string | null;
}) {
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save(link: string) {
    setSaving(true);
    setError(null);
    const result = await setExerciseVideo(exerciseId, link);
    setError(result.error);
    setSaving(false);
  }

  return (
    <div className="mt-3">
      <p className="text-xs font-medium text-stone-300">How-to video</p>
      {videoId && <HowToVideo videoId={videoId} liftName={exerciseName} />}
      <form
        action={(formData) => save(String(formData.get("link") || ""))}
        className="mt-2 flex flex-wrap items-center gap-2"
      >
        <input
          name="link"
          required
          aria-label={`YouTube link for ${exerciseName}`}
          placeholder={videoId ? "Paste a different YouTube link" : "Paste a YouTube link"}
          className={`${inputClass} min-w-0 flex-1 py-1 text-xs`}
        />
        <button
          type="submit"
          disabled={saving}
          className="rounded-full bg-gold px-3 py-1 text-xs font-semibold text-black transition hover:brightness-110 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save"}
        </button>
        {videoId && (
          <button
            type="button"
            disabled={saving}
            onClick={() => save("")}
            className="text-xs text-stone-400 transition hover:text-gold disabled:opacity-50"
          >
            Remove
          </button>
        )}
      </form>
      {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
    </div>
  );
}
