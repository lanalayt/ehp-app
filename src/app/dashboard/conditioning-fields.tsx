"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { inputClass } from "./assign-to-select";
import ExerciseAutocomplete from "./exercise-autocomplete";

type FieldKey = "timeCap" | "rounds" | "work" | "interval";

const FORMATS: { id: string; label: string; fields: FieldKey[] }[] = [
  { id: "amrap", label: "AMRAP", fields: ["timeCap"] },
  { id: "for_time", label: "For Time", fields: ["timeCap"] },
  { id: "rft", label: "Rounds For Time", fields: ["rounds", "timeCap"] },
  { id: "emom", label: "EMOM", fields: ["rounds", "interval"] },
  { id: "tabata", label: "Tabata", fields: ["rounds", "work", "interval"] },
  { id: "death_by", label: "Death By", fields: ["interval"] },
  { id: "chipper", label: "Chipper", fields: ["timeCap"] },
  { id: "custom", label: "Custom", fields: ["timeCap", "rounds", "work", "interval"] },
];

const FIELD_META: Record<FieldKey, { label: string; name: string }> = {
  timeCap: { label: "Time cap (min)", name: "conditioningTimeCap" },
  rounds: { label: "Rounds", name: "conditioningRounds" },
  work: { label: "Work (sec)", name: "conditioningWork" },
  interval: { label: "Interval (sec)", name: "conditioningRest" },
};

export type ConditioningMovementDefault = { id: string; name: string; repsOrDistance: string };

let movementKeySeq = 0;
function nextMovementKey() {
  movementKeySeq += 1;
  return movementKeySeq;
}

export default function ConditioningFields({
  defaultName = "",
  defaultFormatLabel = "",
  defaultValues = {},
  defaultMovements,
  defaultNotes = "",
  exercises = [],
}: {
  defaultName?: string;
  defaultFormatLabel?: string;
  defaultValues?: Partial<Record<FieldKey, string>>;
  defaultMovements?: ConditioningMovementDefault[];
  defaultNotes?: string;
  exercises?: string[];
}) {
  const matchedFormat = FORMATS.find(
    (f) => f.label.toLowerCase() === defaultFormatLabel.toLowerCase()
  );
  const [formatId, setFormatId] = useState(
    matchedFormat ? matchedFormat.id : defaultFormatLabel ? "custom" : FORMATS[0].id
  );
  const [customFormat, setCustomFormat] = useState(matchedFormat ? "" : defaultFormatLabel);
  const [movementRows, setMovementRows] = useState(
    defaultMovements && defaultMovements.length > 0
      ? defaultMovements.map((m) => ({ key: nextMovementKey(), ...m }))
      : [{ key: nextMovementKey(), id: "", name: "", repsOrDistance: "" }]
  );

  const format = FORMATS.find((f) => f.id === formatId) ?? FORMATS[0];
  // Falls back to "Custom" rather than submitting an empty string if the
  // name is left blank — an empty conditioningFormat makes the save logic
  // think no conditioning was added at all (and deletes any existing block
  // when editing).
  const formatValue = formatId === "custom" ? customFormat.trim() || "Custom" : format.label;

  return (
    <>
      <label className="flex flex-col gap-1 text-xs font-medium text-stone-400">
        Name (optional)
        <input
          type="text"
          name="conditioningName"
          defaultValue={defaultName}
          placeholder="e.g. Helen, Friday Burner"
          className={inputClass}
        />
      </label>

      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <label className="col-span-2 flex flex-col gap-1 text-xs font-medium text-stone-400 sm:col-span-1 sm:w-40">
          Format
          <select
            value={formatId}
            onChange={(e) => setFormatId(e.target.value)}
            className={`${inputClass} py-2.5`}
          >
            {FORMATS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
        </label>
        <input type="hidden" name="conditioningFormat" value={formatValue} />

        {formatId === "custom" && (
          <label className="col-span-2 flex flex-col gap-1 text-xs font-medium text-stone-400 sm:col-span-1 sm:w-40">
            Custom format name
            <input
              type="text"
              value={customFormat}
              onChange={(e) => setCustomFormat(e.target.value)}
              placeholder="e.g. Ladder"
              className={`${inputClass} py-2.5`}
            />
          </label>
        )}

        {format.fields.map((key) => {
          const meta = FIELD_META[key];
          return (
            <label
              key={key}
              className="flex flex-col gap-1 text-xs font-medium text-stone-400 sm:w-32"
            >
              {meta.label}
              <input
                type="number"
                name={meta.name}
                defaultValue={defaultValues[key] ?? ""}
                className={`${inputClass} w-full py-2.5`}
              />
            </label>
          );
        })}
      </div>

      {movementRows.map((row) => (
        <div key={row.key} className="flex min-w-0 gap-2">
          <input type="hidden" name="movementId" value={row.id} />
          <div className="min-w-0 flex-1">
            <ExerciseAutocomplete
              name="conditioningMovement"
              placeholder="Movement (e.g. Burpees)"
              exercises={exercises}
              defaultValue={row.name}
              className="w-full"
            />
          </div>
          <input
            type="text"
            name="conditioningMovementReps"
            placeholder="Reps / distance"
            autoComplete="off"
            defaultValue={row.repsOrDistance}
            className={`w-24 min-w-0 sm:w-32 ${inputClass}`}
          />
          {movementRows.length > 1 && (
            <button
              type="button"
              onClick={() => setMovementRows((r) => r.filter((x) => x.key !== row.key))}
              aria-label="Remove movement"
              className="shrink-0 rounded-md border border-stone-700 p-2 text-stone-500 transition hover:border-red-400 hover:text-red-400"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      ))}
      <button
        type="button"
        onClick={() =>
          setMovementRows((r) => [...r, { key: nextMovementKey(), id: "", name: "", repsOrDistance: "" }])
        }
        className="flex w-fit items-center gap-1 text-xs font-medium text-gold"
      >
        <Plus className="h-3.5 w-3.5" />
        Add movement
      </button>

      <textarea
        name="conditioningNotes"
        placeholder="Notes (scaling, cap details, etc.)"
        rows={2}
        defaultValue={defaultNotes}
        className={inputClass}
      />
    </>
  );
}
