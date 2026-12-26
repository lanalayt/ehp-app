"use client";

import { useState } from "react";
import ProgramPicker from "@/app/program-picker";
import { changeProgram } from "../actions";

export default function ProgramForm({ current }: { current: string }) {
  const [saved, setSaved] = useState(current);
  const [selected, setSelected] = useState(current);
  const [code, setCode] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    const { error } = await changeProgram(selected, code).catch(() => ({
      error: "Couldn't save. Check your connection and try again.",
    }));
    setSaving(false);
    if (error) {
      setMessage({ ok: false, text: error });
      return;
    }
    setSaved(selected);
    setMessage({ ok: true, text: "Program updated." });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <ProgramPicker
        value={selected}
        onChange={(id) => {
          setSelected(id);
          setMessage(null);
        }}
        code={code}
        onCodeChange={setCode}
        codeHint="Already used your code? Leave this blank."
      />
      <button
        type="submit"
        disabled={saving || selected === saved}
        className="mt-2 rounded-md bg-gold py-2 font-semibold text-black transition hover:brightness-110 disabled:opacity-50"
      >
        {saving ? "Saving..." : "Save program"}
      </button>
      {message && (
        <p role="status" className={`text-sm ${message.ok ? "text-gold" : "text-red-400"}`}>
          {message.text}
        </p>
      )}
    </form>
  );
}
