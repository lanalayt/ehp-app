// Epley formula. Capped to <=12 reps — beyond that the estimate gets unreliable,
// though the set still counts as a normal logged set/history entry.
export function estimatedOneRepMax(weight: number, reps: number): number | null {
  if (weight <= 0 || reps <= 0 || reps > 12) return null;
  return weight * (1 + reps / 30);
}

// The highest estimate ever seen, never the most recent one. A deload week's
// lighter sets just don't win this max() — so the estimate can't look like it
// dropped just because the athlete trained light on purpose.
export function bestEstimatedMax(sets: { reps: number; weight: number }[]): number {
  return sets.reduce((best, s) => {
    const estimate = estimatedOneRepMax(s.weight, s.reps);
    return estimate && estimate > best ? estimate : best;
  }, 0);
}

export function roundToNearest(value: number, increment: number): number {
  return Math.round(value / increment) * increment;
}
