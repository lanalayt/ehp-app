"use client";

import { useRef, useState } from "react";
import { searchExercises } from "@/lib/exercise-search";
import { inputClass } from "./assign-to-select";

export default function ExerciseAutocomplete({
  name,
  placeholder,
  exercises,
  defaultValue = "",
  className = "",
  onValueChange,
}: {
  name: string;
  placeholder: string;
  exercises: string[];
  defaultValue?: string;
  className?: string;
  onValueChange?: (value: string) => void;
}) {
  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const matches = value.trim()
    ? searchExercises(exercises.map((name) => ({ name })), value)
        .slice(0, 12)
        .map((e) => e.name)
    : [];

  return (
    <div ref={containerRef} className="relative">
      <input
        type="text"
        name={name}
        placeholder={placeholder}
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          onValueChange?.(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        autoComplete="off"
        className={`${inputClass} ${className}`}
      />
      {open && matches.length > 0 && (
        <ul className="absolute z-10 mt-1 max-h-48 w-full overflow-y-auto rounded-md border border-stone-700 bg-black shadow-xl">
          {matches.map((option) => (
            <li key={option}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setValue(option);
                  onValueChange?.(option);
                  setOpen(false);
                }}
                className="block w-full px-3 py-2 text-left text-sm text-cream hover:bg-stone-800"
              >
                {option}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
