import Image from "next/image";
import { TRAINING_PROGRAMS } from "@/lib/training-programs";

export default function ProgramPicker({
  value,
  onChange,
  code,
  onCodeChange,
  codeHint,
}: {
  value: string;
  onChange: (id: string) => void;
  code: string;
  onCodeChange: (code: string) => void;
  // Set when the code can be left blank, to explain when.
  codeHint?: string;
}) {
  return (
    <fieldset>
      <legend className="mb-3 text-sm font-medium text-stone-300">
        Choose your program
      </legend>
      <div className="grid gap-4 sm:grid-cols-2">
        {TRAINING_PROGRAMS.map(({ id, name, logo, description, reference }) => (
          <label
            key={id}
            className={`relative flex cursor-pointer flex-col items-center gap-3 rounded-xl border border-stone-700 bg-black p-4 text-center transition hover:border-stone-500 has-checked:border-gold has-checked:ring-1 has-checked:ring-gold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gold ${logo ? "" : "sm:col-span-2"}`}
          >
            <input
              type="radio"
              name="program"
              value={id}
              required
              checked={value === id}
              onChange={() => onChange(id)}
              className="absolute right-3 top-3 h-4 w-4 accent-gold"
            />
            {logo ? (
              <Image src={logo} alt={name} width={710} height={383} sizes="240px" className="h-auto w-full max-w-56" />
            ) : (
              <span className="font-display pt-1 text-4xl leading-none tracking-wide text-cream">
                {name}
              </span>
            )}
            <span className="text-xs leading-relaxed text-stone-400">
              {description}
              {reference && <span className="mt-1 block text-gold">{reference}</span>}
            </span>
          </label>
        ))}
      </div>
      {value === "one_on_one" && (
        <label className="mt-4 flex flex-col gap-2 text-sm text-stone-300">
          Referral code from your coach
          <input
            type="text"
            required={!codeHint}
            value={code}
            onChange={(e) => onCodeChange(e.target.value)}
            autoComplete="off"
            autoCapitalize="characters"
            className="rounded-md border border-stone-700 bg-black px-4 py-2 text-base uppercase tracking-wider text-cream outline-none focus:border-gold"
          />
          {codeHint && <span className="text-xs text-stone-500">{codeHint}</span>}
        </label>
      )}
    </fieldset>
  );
}
