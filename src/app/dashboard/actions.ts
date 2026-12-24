"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function assignWorkout(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not logged in");

  const athleteId = String(formData.get("athleteId"));
  const title = String(formData.get("title"));
  const workoutDate = String(formData.get("workoutDate"));

  const exerciseNames = formData.getAll("exerciseName") as string[];
  const exerciseSets = formData.getAll("exerciseSets") as string[];
  const exerciseReps = formData.getAll("exerciseReps") as string[];
  const exerciseWeights = formData.getAll("exerciseWeight") as string[];

  const { data: program, error: programError } = await supabase
    .from("programs")
    .insert({ coach_id: user.id, athlete_id: athleteId, name: title })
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
