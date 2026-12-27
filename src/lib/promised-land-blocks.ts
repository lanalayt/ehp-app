// The 2027 training calendar blocks, matching the Promised Land training
// program graphic on the public homepage. Dates are plain "YYYY-MM-DD",
// each block runs Monday through Sunday.
export type TrainingBlock = {
  name: string;
  start: string;
  end: string;
  isReload: boolean;
};

export const PROMISED_LAND_BLOCKS: TrainingBlock[] = [
  { name: "Foundation", start: "2027-01-04", end: "2027-02-14", isReload: false },
  { name: "Fortress", start: "2027-02-15", end: "2027-03-28", isReload: false },
  { name: "Easter Reload", start: "2027-03-29", end: "2027-04-04", isReload: true },
  { name: "Conquest", start: "2027-04-05", end: "2027-05-30", isReload: false },
  { name: "Murph Reload", start: "2027-05-31", end: "2027-06-06", isReload: true },
  { name: "Valor", start: "2027-06-07", end: "2027-07-18", isReload: false },
  { name: "Harvest", start: "2027-07-19", end: "2027-08-29", isReload: false },
  { name: "Summer Reload", start: "2027-08-30", end: "2027-09-05", isReload: true },
  { name: "Might", start: "2027-09-06", end: "2027-10-17", isReload: false },
  { name: "Kingdom", start: "2027-10-18", end: "2027-11-21", isReload: false },
  { name: "Thanksgiving Reload", start: "2027-11-22", end: "2027-11-28", isReload: true },
  { name: "Standard", start: "2027-11-29", end: "2027-12-26", isReload: false },
  { name: "Transition Reload", start: "2027-12-27", end: "2028-01-02", isReload: true },
];

export function currentTrainingBlock(today: string): TrainingBlock | null {
  return PROMISED_LAND_BLOCKS.find((b) => today >= b.start && today <= b.end) ?? null;
}

// Always shows something while the program is relevant: the block
// containing today, or the very first block if the program hasn't started
// yet. Null only once the whole program is over.
export function displayTrainingBlock(today: string): TrainingBlock | null {
  const active = currentTrainingBlock(today);
  if (active) return active;
  const first = PROMISED_LAND_BLOCKS[0];
  if (today < first.start) return first;
  return null;
}
