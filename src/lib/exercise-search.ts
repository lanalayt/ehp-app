const SHORTHAND: Record<string, string> = {
  db: "dumbbell",
  bb: "barbell",
  kb: "kettlebell",
  rdl: "romanian deadlift",
  ohp: "overhead press",
};

// "Pull-up", "pull up" and "PULL UP" should all find each other.
function normalize(text: string) {
  return text.toLowerCase().replace(/-/g, " ").replace(/['’]/g, "").replace(/\s+/g, " ").trim();
}

// Finds exercises containing every word typed, in any order. Best matches come
// first: names with a word that starts with the search, then shorter (more basic) names.
export function searchExercises<T extends { name: string }>(exercises: T[], query: string): T[] {
  const words = normalize(query)
    .split(" ")
    .filter(Boolean)
    .flatMap((w) => (Object.hasOwn(SHORTHAND, w) ? SHORTHAND[w].split(" ") : [w]));
  if (words.length === 0) return exercises;

  const phrase = words.join(" ");
  return exercises
    .map((exercise) => ({ exercise, name: normalize(exercise.name) }))
    .filter(({ name }) => words.every((w) => name.includes(w)))
    .sort(
      (a, b) =>
        Number(` ${b.name}`.includes(` ${phrase}`)) - Number(` ${a.name}`.includes(` ${phrase}`)) ||
        a.name.length - b.name.length ||
        a.name.localeCompare(b.name)
    )
    .map(({ exercise }) => exercise);
}
