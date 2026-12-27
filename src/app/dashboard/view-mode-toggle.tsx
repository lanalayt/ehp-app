import { setViewMode } from "./actions";

export default function ViewModeToggle({ mode }: { mode: "coach" | "athlete" }) {
  return (
    <form action={setViewMode.bind(null, mode === "coach" ? "athlete" : "coach")}>
      <button
        type="submit"
        className="whitespace-nowrap rounded-full border border-gold/50 px-4 py-1.5 text-xs font-bold tracking-wide text-gold transition hover:bg-gold hover:text-black"
      >
        {mode === "coach" ? "ATHLETE MODE" : "COACH MODE"}
      </button>
    </form>
  );
}
