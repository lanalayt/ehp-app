import { TRAINING_PROGRAMS } from "@/lib/training-programs";

export type Athlete = {
  id: string;
  full_name: string | null;
  training_program: string | null;
};

export const inputClass =
  "rounded-md border border-stone-700 bg-black px-3 py-2 text-sm text-cream outline-none placeholder:text-stone-600 focus:border-gold";

export default function AssignToSelect({
  athletes,
  defaultValue = "",
}: {
  athletes: Athlete[];
  defaultValue?: string;
}) {
  return (
    <select
      name="assignTo"
      aria-label="Assign to"
      required
      defaultValue={defaultValue}
      className={inputClass}
    >
      <option value="">Assign to...</option>
      <optgroup label="Whole program">
        {TRAINING_PROGRAMS.filter((p) => p.isGroup).map((p) => (
          <option key={p.id} value={`program:${p.id}`}>
            Everyone on {p.name}
          </option>
        ))}
      </optgroup>
      <optgroup label="One athlete">
        {athletes.map((a) => (
          <option key={a.id} value={a.id}>
            {a.full_name || a.id}
            {a.training_program ? ` (${a.training_program})` : ""}
          </option>
        ))}
      </optgroup>
    </select>
  );
}
