"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Image as ImageIcon, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { createPost } from "./actions";

export default function CommunityCompose({ board }: { board: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const supabase = createClient();
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setError("Not logged in");
      setUploading(false);
      return;
    }

    const path = `${user.id}/${Date.now()}-${file.name}`;
    const { error: uploadError } = await supabase.storage
      .from("community-images")
      .upload(path, file);

    setUploading(false);

    if (uploadError) {
      setError(uploadError.message);
      return;
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("community-images").getPublicUrl(path);
    setImageUrl(publicUrl);
  }

  function clearImage() {
    setImageUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <form
      ref={formRef}
      action={async (formData) => {
        await createPost(formData);
        formRef.current?.reset();
        clearImage();
      }}
      className="rounded-2xl border border-stone-800 bg-stone-900 p-4"
    >
      <input type="hidden" name="board" value={board} />
      <input type="hidden" name="imageUrl" value={imageUrl ?? ""} />
      <textarea
        name="body"
        required
        rows={2}
        placeholder="Share something with the team..."
        className="w-full resize-none rounded-md border border-stone-700 bg-black px-3 py-2 text-sm text-cream outline-none placeholder:text-stone-600 focus:border-gold"
      />

      {imageUrl && (
        <div className="relative mt-2 h-40 w-40 overflow-hidden rounded-lg border border-stone-700">
          <Image src={imageUrl} alt="Attached" fill className="object-cover" />
          <button
            type="button"
            onClick={clearImage}
            aria-label="Remove photo"
            className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-cream transition hover:text-red-400"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      {error && <p className="mt-2 text-xs text-red-400">{error}</p>}

      <div className="mt-2 flex items-center gap-2">
        <button
          type="submit"
          className="rounded-full bg-gold px-4 py-1.5 text-sm font-semibold text-black transition hover:brightness-110"
        >
          Post
        </button>
        <label className="flex cursor-pointer items-center gap-1.5 rounded-full border border-stone-700 px-3 py-1.5 text-xs font-medium text-stone-300 transition hover:border-gold hover:text-gold">
          <ImageIcon className="h-3.5 w-3.5" />
          {uploading ? "Uploading..." : imageUrl ? "Change photo" : "Add photo"}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            disabled={uploading}
            className="hidden"
          />
        </label>
      </div>
    </form>
  );
}
