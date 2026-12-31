"use client";

import { useRef } from "react";
import { createPost } from "./actions";

export default function CommunityCompose({ board }: { board: string }) {
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={formRef}
      action={async (formData) => {
        await createPost(formData);
        formRef.current?.reset();
      }}
      className="rounded-2xl border border-stone-800 bg-stone-900 p-4"
    >
      <input type="hidden" name="board" value={board} />
      <textarea
        name="body"
        required
        rows={2}
        placeholder="Share something with the team..."
        className="w-full resize-none rounded-md border border-stone-700 bg-black px-3 py-2 text-sm text-cream outline-none placeholder:text-stone-600 focus:border-gold"
      />
      <button
        type="submit"
        className="mt-2 rounded-full bg-gold px-4 py-1.5 text-sm font-semibold text-black transition hover:brightness-110"
      >
        Post
      </button>
    </form>
  );
}
