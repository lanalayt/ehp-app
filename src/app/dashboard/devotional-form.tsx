"use client";

import { useState } from "react";
import LatinCross from "./latin-cross";
import { upsertDevotional } from "./actions";

export default function DevotionalForm({
  today,
  existingTitle,
  existingBody,
}: {
  today: string;
  existingTitle: string;
  existingBody: string;
}) {
  const [saved, setSaved] = useState(false);

  return (
    <form
      action={async (formData) => {
        setSaved(false);
        await upsertDevotional(formData);
        setSaved(true);
      }}
      className="flex flex-col gap-3 rounded-2xl border border-stone-800 bg-stone-900 p-5"
    >
      <div className="flex items-center gap-2">
        <LatinCross className="h-4 w-4 text-gold" />
        <h2 className="font-display text-xl tracking-wide text-cream">DAILY GOSPEL</h2>
      </div>

      <input type="hidden" name="devotionalDate" value={today} />
      <input
        type="text"
        name="title"
        placeholder="Title (e.g. a verse reference)"
        required
        defaultValue={existingTitle}
        className="rounded-md border border-stone-700 bg-black px-4 py-2 text-cream outline-none placeholder:text-stone-500 focus:border-gold"
      />
      <textarea
        name="body"
        placeholder="Today's devotional..."
        required
        rows={4}
        defaultValue={existingBody}
        className="rounded-md border border-stone-700 bg-black px-4 py-2 text-cream outline-none placeholder:text-stone-500 focus:border-gold"
      />

      <button
        type="submit"
        className="w-fit rounded-md bg-gold px-4 py-2 text-sm font-semibold text-black transition hover:brightness-110"
      >
        {existingTitle ? "Update today's post" : "Post today's devotional"}
      </button>
      {saved && <span className="text-sm text-gold">Saved</span>}
    </form>
  );
}
