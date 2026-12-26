"use server";

import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { TRAINING_PROGRAMS } from "@/lib/training-programs";
import type { ImportedWorkout } from "@/lib/parse-program";

// "program:train" means everyone on TRAIN; anything else is one athlete's id.
function groupProgram(assignTo: string) {
  return TRAINING_PROGRAMS.find((p) => p.isGroup && assignTo === `program:${p.id}`);
}

export async function assignWorkout(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not logged in");

  const assignTo = String(formData.get("assignTo"));
  const title = String(formData.get("title"));
  const workoutDate = String(formData.get("workoutDate"));

  const exerciseNames = formData.getAll("exerciseName") as string[];
  const exerciseSets = formData.getAll("exerciseSets") as string[];
  const exerciseReps = formData.getAll("exerciseReps") as string[];
  const exerciseWeights = formData.getAll("exerciseWeight") as string[];

  const group = groupProgram(assignTo);

  const { data: program, error: programError } = group
    ? await supabase
        .from("programs")
        .upsert(
          { coach_id: user.id, track: group.id, name: group.name },
          { onConflict: "coach_id,track" }
        )
        .select("id")
        .single()
    : await supabase
        .from("programs")
        .insert({ coach_id: user.id, athlete_id: assignTo, name: title })
        .select("id")
        .single();
  if (programError) throw new Error(programError.message);

  const { data: workout, error: workoutError } = await supabase
    .from("workouts")
    .insert({
      program_id: program.id,
      title,
      workout_date: workoutDate,
    })
    .select("id")
    .single();
  if (workoutError) throw new Error(workoutError.message);

  const exercises = exerciseNames
    .map((name, i) => ({
      workout_id: workout.id,
      name,
      target_sets: parseInt(exerciseSets[i], 10) || 1,
      target_reps: exerciseReps[i] || "",
      target_weight: exerciseWeights[i] || "",
      order_index: i,
    }))
    .filter((ex) => ex.name.trim() !== "");

  if (exercises.length > 0) {
    const { error: exercisesError } = await supabase
      .from("workout_exercises")
      .insert(exercises);
    if (exercisesError) throw new Error(exercisesError.message);
  }

  revalidatePath("/dashboard");
}

export async function logSets(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not logged in");

  const workoutExerciseId = String(formData.get("workoutExerciseId"));
  const setCount = parseInt(String(formData.get("setCount")), 10);

  const rows = [];
  for (let i = 1; i <= setCount; i++) {
    const reps = formData.get(`reps-${i}`);
    const weight = formData.get(`weight-${i}`);
    if (!reps && !weight) continue;
    rows.push({
      workout_exercise_id: workoutExerciseId,
      athlete_id: user.id,
      set_number: i,
      reps_completed: reps ? parseInt(String(reps), 10) : null,
      weight_used: weight ? parseFloat(String(weight)) : null,
    });
  }

  if (rows.length > 0) {
    const { error } = await supabase
      .from("set_logs")
      .upsert(rows, { onConflict: "workout_exercise_id,athlete_id,set_number" });
    if (error) throw new Error(error.message);
  }

  revalidatePath("/dashboard");
}

export async function submitFeedback(formData: FormData) {
  const supabase = await createClient();
  const videoId = String(formData.get("videoId"));
  const feedback = String(formData.get("feedback"));

  const { error } = await supabase
    .from("lift_videos")
    .update({ coach_feedback: feedback })
    .eq("id", videoId);
  if (error) throw new Error(error.message);

  revalidatePath("/dashboard");
}

export async function changeProgram(
  programId: string,
  code: string
): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You've been logged out. Log in and try again." };

  if (!TRAINING_PROGRAMS.some((p) => p.id === programId)) {
    return { error: "Choose a program first." };
  }

  const { data, error } = await supabase.rpc("set_training_program", {
    program: programId,
    input_code: code,
  });
  if (data === "invalid_code") {
    return { error: "That referral code isn't valid or has already been used." };
  }
  if (error) return { error: "Couldn't save your program. Please try again." };

  revalidatePath("/dashboard", "layout");
  return { error: null };
}

export async function createCoachingCode(): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You've been logged out. Log in and try again." };

  // No 0/O or 1/I/L, so codes are easy to read out and type.
  const letters = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const code = Array.from({ length: 8 }, () => letters[randomInt(letters.length)]).join("");

  const { error } = await supabase
    .from("coaching_codes")
    .insert({ code, coach_id: user.id });
  if (error) return { error: "Couldn't create a code. Please try again." };

  revalidatePath("/dashboard");
  return { error: null };
}

export async function importWorkouts(
  assignTo: string,
  workouts: ImportedWorkout[]
): Promise<{ error: string } | { saved: number; kept: string[] }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You've been logged out. Log in and try again." };

  const group = groupProgram(assignTo);
  const { data, error } = await supabase.rpc("import_workouts", {
    target_track: group?.id ?? null,
    target_athlete: group ? null : assignTo,
    target_name: group?.name ?? "1V1",
    items: workouts,
  });
  if (error) return { error: "Couldn't save these workouts, so nothing was added. Please try again." };

  revalidatePath("/dashboard");
  return data;
}
