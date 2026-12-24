"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Video } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function VideoUploader({
  workoutExerciseId,
}: {
  workoutExerciseId: string;
}) {
  const router = useRouter();
  const supabase = createClient();
  const inputRef = useRef<HTMLInputElement>(null);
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
      .from("lift-videos")
      .upload(path, file);

    if (uploadError) {
      setError(uploadError.message);
      setUploading(false);
      return;
    }

    const { error: insertError } = await supabase.from("lift_videos").insert({
      workout_exercise_id: workoutExerciseId,
      athlete_id: user.id,
      storage_path: path,
    });

    setUploading(false);

    if (insertError) {
      setError(insertError.message);
      return;
    }

    if (inputRef.current) inputRef.current.value = "";
    router.refresh();
  }

  return (
    <div className="mt-2">
      <label className="flex w-fit cursor-pointer items-center gap-2 rounded-md border border-zinc-700 px-3 py-1.5 text-sm font-medium text-white transition hover:border-[#00AEEF] hover:text-[#00AEEF]">
        <Video className="h-4 w-4" />
        {uploading ? "Uploading..." : "Upload video"}
        <input
          ref={inputRef}
          type="file"
          accept="video/*"
          onChange={handleFileChange}
          disabled={uploading}
          className="hidden"
        />
      </label>
      {error && <p className="mt-1 text-sm text-red-400">{error}</p>}
    </div>
  );
}
