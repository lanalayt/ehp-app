"use client";

import { useState } from "react";
import { submitFeedback } from "./actions";

export default function FeedbackForm({
  videoId,
  existingFeedback,
}: {
  videoId: string;
  existingFeedback: string | null;
}) {
  const [saved, setSaved] = useState(false);

  return (
    <form
      action={async (formData) => {
        setSaved(false);
        await submitFeedback(formData);
        setSaved(true);
      }}
      className="mt-2 flex flex-col gap-2"
    >
      <input type="hidden" name="videoId" value={videoId} />
      <textarea
        name="feedback"
        defaultValue={existingFeedback ?? ""}
        placeholder="Leave feedback on this lift..."
        className="rounded-md border border-stone-700 bg-black px-3 py-2 text-sm text-cream outline-none placeholder:text-stone-600 focus:border-gold"
        rows={2}
      />
      <button
        type="submit"
        className="w-fit rounded-md bg-gold px-3 py-1.5 text-sm font-semibold text-black transition hover:brightness-110"
      >
        Save feedback
      </button>
      {saved && <span className="text-sm text-gold">Saved</span>}
    </form>
  );
}
