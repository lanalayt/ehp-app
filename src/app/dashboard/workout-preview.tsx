import { X } from "lucide-react";
import { summarizeSet, type SetTarget } from "./weights-row";

export type PreviewData = {
  assignToLabel: string;
  title: string;
  workoutDate: string;
  notes: string;
  warmupItems: { name: string; repsOrDistance: string }[];
  weightsExercises: {
    label: string;
    name: string;
    sets: SetTarget[];
    restSeconds: string;
    timed: boolean;
  }[];
  conditioning: {
    name: string;
    format: string;
    timeCap: string;
    rounds: string;
    work: string;
    rest: string;
    movements: { name: string; repsOrDistance: string }[];
    notes: string;
  } | null;
};

// Builds a read-only snapshot of everything currently typed into the form,
// by reading its live FormData — lets "Preview" show exactly what "Assign"
// would submit, without duplicating every field as React state.
export function buildPreview(form: HTMLFormElement): PreviewData {
  const fd = new FormData(form);
  const select = form.querySelector('select[name="assignTo"]') as HTMLSelectElement | null;
  const assignToLabel = select?.selectedOptions[0]?.text || "—";

  const warmupNames = fd.getAll("warmupItem") as string[];
  const warmupRepsRaw = fd.getAll("warmupReps") as string[];
  const warmupItems = warmupNames
    .map((name, i) => ({ name, repsOrDistance: warmupRepsRaw[i] || "" }))
    .filter((w) => w.name.trim());

  const labels = fd.getAll("weightsLabel") as string[];
  const names = fd.getAll("weightsExercise") as string[];
  const rests = fd.getAll("weightsRest") as string[];
  const timeds = fd.getAll("weightsTimed") as string[];
  const setsRaw = fd.getAll("weightsSetTargets") as string[];
  const weightsExercises = names
    .map((name, i) => ({
      label: labels[i] || String(i + 1),
      name,
      sets: JSON.parse(setsRaw[i] || "[]") as SetTarget[],
      restSeconds: rests[i] || "",
      timed: timeds[i] === "true",
    }))
    .filter((e) => e.name.trim() !== "");

  const conditioningFormat = String(fd.get("conditioningFormat") || "").trim();
  const movementNames = fd.getAll("conditioningMovement") as string[];
  const movementReps = fd.getAll("conditioningMovementReps") as string[];
  const conditioning = conditioningFormat
    ? {
        name: String(fd.get("conditioningName") || ""),
        format: conditioningFormat,
        timeCap: String(fd.get("conditioningTimeCap") || ""),
        rounds: String(fd.get("conditioningRounds") || ""),
        work: String(fd.get("conditioningWork") || ""),
        rest: String(fd.get("conditioningRest") || ""),
        movements: movementNames
          .map((name, i) => ({ name, repsOrDistance: movementReps[i] || "" }))
          .filter((m) => m.name.trim() !== ""),
        notes: String(fd.get("conditioningNotes") || ""),
      }
    : null;

  return {
    assignToLabel,
    title: String(fd.get("title") || ""),
    workoutDate: String(fd.get("workoutDate") || ""),
    notes: String(fd.get("notes") || ""),
    warmupItems,
    weightsExercises,
    conditioning,
  };
}

export default function WorkoutPreview({
  data,
  submitting,
  onEdit,
}: {
  data: PreviewData;
  submitting: boolean;
  onEdit: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 sm:items-center sm:p-4"
      onClick={onEdit}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full flex-col overflow-y-auto rounded-t-2xl border border-stone-800 bg-stone-900 p-6 sm:max-w-lg sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-gold">
              {data.assignToLabel}
            </p>
            <h2 className="font-display text-3xl tracking-wide text-cream">
              {(data.title || "Workout").toUpperCase()}
            </h2>
            <p className="text-sm text-stone-500">{data.workoutDate}</p>
          </div>
          <button
            type="button"
            onClick={onEdit}
            aria-label="Close"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-stone-700 text-stone-400 transition hover:border-gold hover:text-gold"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {data.notes && <p className="mt-3 text-sm text-stone-400">{data.notes}</p>}

        {data.warmupItems.length > 0 && (
          <div className="mt-4">
            <h3 className="text-base font-semibold uppercase tracking-wide text-stone-200">
              Warmup
            </h3>
            <ul className="mt-2 flex flex-col gap-1.5">
              {data.warmupItems.map((item, i) => (
                <li key={i} className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-cream">{item.name}</span>
                  {item.repsOrDistance && (
                    <span className="shrink-0 text-stone-400">{item.repsOrDistance}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        {data.weightsExercises.length > 0 && (
          <div className="mt-4">
            <h3 className="text-base font-semibold uppercase tracking-wide text-stone-200">
              Weights
            </h3>
            <ul className="mt-2 flex flex-col gap-3">
              {data.weightsExercises.map((ex, i) => (
                <li key={i} className="text-sm">
                  <p className="font-medium text-cream">
                    <span className="text-gold">{ex.label}.</span> {ex.name}
                  </p>
                  <ul className="mt-0.5 flex flex-col gap-0.5 text-stone-400">
                    {ex.sets.map((s, j) => (
                      <li key={j}>
                        Set {j + 1}: {summarizeSet(s, ex.timed)}
                      </li>
                    ))}
                  </ul>
                  {ex.restSeconds && (
                    <p className="mt-0.5 text-xs text-stone-500">
                      Rest {ex.restSeconds}s between sets
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        {data.conditioning && (
          <div className="mt-4">
            <h3 className="text-base font-semibold uppercase tracking-wide text-stone-200">
              Conditioning{data.conditioning.name ? ` — ${data.conditioning.name}` : ""}
            </h3>
            <p className="mt-1 text-sm font-medium text-gold">{data.conditioning.format}</p>
            <p className="text-sm text-stone-400">
              {[
                data.conditioning.timeCap && `${data.conditioning.timeCap} min cap`,
                data.conditioning.rounds && `${data.conditioning.rounds} rounds`,
                data.conditioning.work && `${data.conditioning.work}s work`,
                data.conditioning.rest && `${data.conditioning.rest}s rest`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {data.conditioning.movements.length > 0 && (
              <ul className="mt-2 flex flex-col gap-1.5">
                {data.conditioning.movements.map((m, i) => (
                  <li key={i} className="flex items-center justify-between gap-3 text-sm">
                    <span className="text-cream">{m.name}</span>
                    {m.repsOrDistance && (
                      <span className="shrink-0 text-stone-400">{m.repsOrDistance}</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {data.conditioning.notes && (
              <p className="mt-2 text-sm text-stone-500">{data.conditioning.notes}</p>
            )}
          </div>
        )}

        {data.warmupItems.length === 0 &&
          data.weightsExercises.length === 0 &&
          !data.conditioning && (
            <p className="mt-4 text-sm text-stone-400">
              Nothing added yet — go back and build out the workout.
            </p>
          )}

        <div className="mt-6 flex flex-col gap-2">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-full bg-gold px-6 py-3 text-sm font-semibold text-black transition hover:brightness-110 disabled:opacity-50"
          >
            {submitting ? "Assigning..." : "Assign"}
          </button>
          <button
            type="button"
            onClick={onEdit}
            className="rounded-full border border-stone-700 px-6 py-3 text-sm font-semibold text-cream transition hover:border-gold hover:text-gold"
          >
            Edit
          </button>
        </div>
      </div>
    </div>
  );
}
