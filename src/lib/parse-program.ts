import type { Cell } from "read-excel-file/browser";
import { isDate } from "./dates";

export type ImportedExercise = { name: string; sets: number; reps: string; weight: string };
export type ImportedWorkout = { date: string; title: string; exercises: ImportedExercise[] };

const HEADERS: Record<string, string[]> = {
  date: ["date", "day", "workout date"],
  title: ["workout", "title", "workout title", "workout name", "session"],
  exercise: ["exercise", "exercises", "exercise name", "movement", "lift"],
  sets: ["sets", "set"],
  reps: ["reps", "rep", "repetitions"],
  weight: ["weight", "load", "intensity", "target weight"],
};

function readText(cell: Cell | null | undefined): string {
  const value = cell?.value;
  if (value === null || value === undefined) return "";
  // Excel turns reps like "8-10" into August 10th; turn them back.
  if (value instanceof Date) return `${value.getUTCMonth() + 1}-${value.getUTCDate()}`;
  if (typeof value === "number") {
    const isPercent =
      cell?.formatId === 9 || cell?.formatId === 10 || cell?.format?.includes("%");
    return isPercent ? `${+(value * 100).toFixed(2)}%` : String(+value.toFixed(4));
  }
  return String(value).trim();
}

function readDate(cell: Cell | null | undefined): string | null {
  const value = cell?.value;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  const text = readText(cell);
  // US order: month/day/year.
  const us = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4}|\d{2})$/);
  if (!us) return isDate(text) ? text : null;
  const year = us[3].length === 2 ? `20${us[3]}` : us[3];
  const date = `${year}-${us[1].padStart(2, "0")}-${us[2].padStart(2, "0")}`;
  return isDate(date) ? date : null;
}

// One row per exercise. Date and Workout can be left blank on the rows under
// the first exercise of a day. Problems are reported by spreadsheet row number.
export function parseProgram(rows: (Cell | null)[][]) {
  const errors: string[] = [];
  const workouts: ImportedWorkout[] = [];

  const columns: Record<string, number> = {};
  const headerIndex = rows.findIndex((row) => {
    const names = row.map((cell) => readText(cell).toLowerCase());
    for (const [key, options] of Object.entries(HEADERS)) {
      columns[key] = names.findIndex((name) => options.includes(name));
    }
    return columns.date >= 0 && columns.exercise >= 0;
  });
  if (headerIndex < 0) {
    return {
      workouts,
      errors: [
        "Couldn't find the column titles. The first tab needs a row with at least Date and Exercise.",
      ],
    };
  }

  let date: string | null = null;
  let title = "";

  rows.slice(headerIndex + 1).forEach((row, i) => {
    const rowNumber = headerIndex + 2 + i;
    const cell = (key: string) => (columns[key] >= 0 ? row[columns[key]] : null);
    const text = (key: string) => readText(cell(key));
    if (Object.keys(HEADERS).every((key) => text(key) === "")) return;

    if (text("date") !== "") {
      const next = readDate(cell("date"));
      if (!next) {
        errors.push(`Row ${rowNumber}: "${text("date")}" isn't a date. Use one like 1/15/2027.`);
        date = null;
        return;
      }
      if (next !== date) title = "";
      date = next;
    }
    if (text("title") !== "") title = text("title");

    const name = text("exercise");
    if (name === "") {
      // A rest day is just a day with no workout.
      if (/^(rest|off)( day)?$/i.test(title)) return;
      errors.push(`Row ${rowNumber}: the exercise is missing.`);
      return;
    }
    if (!date) {
      errors.push(`Row ${rowNumber}: the date is missing.`);
      return;
    }

    const setsText = text("sets");
    const sets = setsText === "" ? 1 : Number(setsText);
    if (!Number.isInteger(sets) || sets < 1 || sets > 50) {
      errors.push(`Row ${rowNumber}: "${setsText}" isn't a number of sets.`);
      return;
    }

    const workoutTitle = title || "Workout";
    let workout = workouts.find((w) => w.date === date && w.title === workoutTitle);
    if (!workout) {
      workout = { date, title: workoutTitle, exercises: [] };
      workouts.push(workout);
    }
    workout.exercises.push({ name, sets, reps: text("reps"), weight: text("weight") });
  });

  if (workouts.length === 0 && errors.length === 0) errors.push("No workouts found in the first tab.");
  workouts.sort((a, b) => a.date.localeCompare(b.date));
  return { workouts, errors };
}
