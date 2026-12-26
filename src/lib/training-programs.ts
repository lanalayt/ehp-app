export type TrainingProgram = {
  // Must match the check constraint in supabase/training_program.sql.
  id: string;
  name: string;
  logo?: string;
  description: string;
  reference?: string;
  // Group programs share one calendar: every athlete on it gets the same
  // workout on the same date. Otherwise the coach assigns workouts per athlete.
  isGroup: boolean;
};

export const TRAINING_PROGRAMS: TrainingProgram[] = [
  {
    id: "train",
    name: "TRAIN",
    logo: "/programs/train.png",
    description: "“…the sword of the Spirit, which is the word of God.”",
    reference: "Ephesians 6:17",
    isGroup: true,
  },
  {
    id: "built",
    name: "BUILT",
    logo: "/programs/built.png",
    description:
      "“Is not my word like fire, declares the LORD, and like a hammer that breaks the rock in pieces?”",
    reference: "Jeremiah 23:29",
    isGroup: true,
  },
  {
    id: "one_on_one",
    name: "1V1 COACHING",
    description: "Workouts your coach builds just for you. Needs a referral code.",
    isGroup: false,
  },
];

export function trainingProgramName(id: string | null | undefined) {
  return TRAINING_PROGRAMS.find((p) => p.id === id)?.name ?? null;
}
