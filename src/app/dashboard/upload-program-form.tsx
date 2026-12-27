"use client";

import { useRef, useState } from "react";
import { FileSpreadsheet } from "lucide-react";
import { formatDate } from "@/lib/dates";
import { parseProgram, type ImportedWorkout } from "@/lib/parse-program";
import { importWorkouts } from "./actions";
import AssignToSelect, { type Athlete } from "./assign-to-select";

const shortDate = (date: string) =>
  formatDate(date, { weekday: "short", month: "short", day: "numeric", year: "numeric" });

export default function UploadProgramForm({
  athletes,
  defaultAssignTo = "",
}: {
  athletes: Athlete[];
  defaultAssignTo?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");
  const [workouts, setWorkouts] = useState<ImportedWorkout[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // so the same file can be picked again after a fix
    if (!file) return;

    setFileName(file.name);
    setWorkouts([]);
    setErrors([]);
    setResult(null);

    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      setErrors(["This needs to be an Excel .xlsx file. In Excel, use File > Save As and choose .xlsx."]);
      return;
    }
    try {
      const { readSheet } = await import("read-excel-file/browser");
      const parsed = parseProgram(await readSheet(file, 1, { detailed: true }));
      setWorkouts(parsed.workouts);
      setErrors(parsed.errors);
    } catch {
      setErrors(["Couldn't read this file. Check that it opens in Excel and isn't password protected."]);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const assignTo = String(new FormData(e.currentTarget).get("assignTo"));
    setSaving(true);
    setResult(null);
    const response = await importWorkouts(assignTo, workouts).catch(() => ({
      error: "Couldn't save. Check your connection and try again.",
    }));
    setSaving(false);
    if ("error" in response) {
      setErrors([response.error]);
      return;
    }
    const kept = response.kept.length
      ? ` These days were left as they were because athletes have already logged them: ${response.kept.map(shortDate).join(", ")}.`
      : "";
    setResult(`${response.saved} ${response.saved === 1 ? "workout" : "workouts"} added.${kept}`);
    setWorkouts([]);
    setErrors([]);
    setFileName("");
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 rounded-2xl border border-stone-800 bg-stone-900 p-5"
    >
      <h2 className="font-display text-xl tracking-wide text-cream">UPLOAD A PROGRAM</h2>
      <p className="text-sm text-stone-400">
        Add weeks of workouts from an Excel file, one row per exercise.{" "}
        <a href="/program-template.xlsx" download className="font-medium text-gold">
          Download the template
        </a>
      </p>

      <AssignToSelect athletes={athletes} defaultValue={defaultAssignTo} />

      <input
        ref={inputRef}
        type="file"
        accept=".xlsx"
        aria-label="Excel file"
        onChange={handleFile}
        className="hidden"
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="flex w-fit items-center gap-2 rounded-md border border-stone-700 px-4 py-2 text-sm font-medium text-cream transition hover:border-gold hover:text-gold"
      >
        <FileSpreadsheet className="h-4 w-4" />
        {fileName || "Choose Excel file"}
      </button>

      {errors.length > 0 && (
        <div role="alert" className="text-sm text-red-400">
          {workouts.length > 0 && <p className="font-medium">Fix these rows, then choose the file again:</p>}
          <ul>
            {errors.slice(0, 10).map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
          {errors.length > 10 && <p>...and {errors.length - 10} more.</p>}
        </div>
      )}

      {workouts.length > 0 && (
        <>
          <p className="text-sm text-stone-300">
            {workouts.length} {workouts.length === 1 ? "workout" : "workouts"},{" "}
            {shortDate(workouts[0].date)} to {shortDate(workouts[workouts.length - 1].date)}
          </p>
          <ul className="max-h-72 divide-y divide-stone-800 overflow-y-auto rounded-md border border-stone-800 bg-black px-4 text-sm">
            {workouts.map((w) => (
              <li key={w.date + w.title} className="py-3">
                <p className="font-medium text-cream">
                  <span className="text-gold">{shortDate(w.date)}</span> {w.title}
                </p>
                {w.exercises.map((ex, i) => (
                  <p key={i} className="text-stone-400">
                    {ex.name}: {ex.sets} × {ex.reps || "—"}
                    {ex.weight && ` @ ${ex.weight}`}
                  </p>
                ))}
              </li>
            ))}
          </ul>
          {errors.length === 0 && (
            <>
              <p className="text-xs text-stone-500">
                Days that already have a workout will be replaced, unless an athlete has logged them.
              </p>
              <button
                type="submit"
                disabled={saving}
                className="w-fit rounded-md bg-gold px-4 py-2 text-sm font-semibold text-black transition hover:brightness-110 disabled:opacity-50"
              >
                {saving ? "Adding..." : `Add ${workouts.length} ${workouts.length === 1 ? "workout" : "workouts"}`}
              </button>
            </>
          )}
        </>
      )}
      {result && <p role="status" className="text-sm text-gold">{result}</p>}
    </form>
  );
}
