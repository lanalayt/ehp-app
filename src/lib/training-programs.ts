// The ids must match the check constraint in supabase/training_program.sql.
export const TRAINING_PROGRAMS = [
  {
    id: "train",
    name: "TRAIN",
    logo: "/programs/train.png",
    verse: "“…the sword of the Spirit, which is the word of God.”",
    reference: "Ephesians 6:17",
  },
  {
    id: "built",
    name: "BUILT",
    logo: "/programs/built.png",
    verse:
      "“Is not my word like fire, declares the LORD, and like a hammer that breaks the rock in pieces?”",
    reference: "Jeremiah 23:29",
  },
];

export function trainingProgramName(id: string | null) {
  return TRAINING_PROGRAMS.find((p) => p.id === id)?.name ?? null;
}
