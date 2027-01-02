"use server";

import { randomInt } from "node:crypto";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getToday } from "@/lib/today";
import { TRAINING_PROGRAMS } from "@/lib/training-programs";
import { parseYouTubeId } from "@/lib/youtube";
import type { ImportedWorkout } from "@/lib/parse-program";

// Lets a coach preview/use the app as an athlete would, on their own account.
// Purely a UI toggle — role and permissions in the database are unchanged.
export async function setViewMode(mode: "coach" | "athlete") {
  const cookieStore = await cookies();
  if (mode === "athlete") {
    cookieStore.set("view_mode", "athlete", { path: "/", maxAge: 60 * 60 * 24 * 30 });
  } else {
    cookieStore.delete("view_mode");
  }
  revalidatePath("/dashboard", "layout");
}

// "program:train" means everyone on TRAIN; anything else is one athlete's id.
function groupProgram(assignTo: string) {
  return TRAINING_PROGRAMS.find((p) => p.isGroup && assignTo === `program:${p.id}`);
}

// Makes sure every one of these names exists in the shared exercise library
// (creating any that are new), then returns name -> id so callers can link
// each workout_exercises row to its canonical lift.
async function resolveExerciseIds(
  supabase: Awaited<ReturnType<typeof createClient>>,
  names: string[]
): Promise<Map<string, string>> {
  const unique = Array.from(new Set(names.map((n) => n.trim()).filter(Boolean)));
  if (unique.length === 0) return new Map();

  await supabase
    .from("exercises")
    .upsert(
      unique.map((name) => ({ name })),
      { onConflict: "name", ignoreDuplicates: true }
    );

  const { data } = await supabase.from("exercises").select("id, name").in("name", unique);
  return new Map((data ?? []).map((e) => [e.name, e.id]));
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
  const notes = String(formData.get("notes") || "").trim();

  const group = groupProgram(assignTo);

  const { data: program, error: programError } = group
    ? await supabase
        .from("programs")
        .upsert(
          { coach_id: user.id, track: group.id, name: group.name },
          { onConflict: "track" }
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
      notes: notes || null,
    })
    .select("id")
    .single();
  if (workoutError) throw new Error(workoutError.message);

  const warmupReps = formData.getAll("warmupReps") as string[];
  const warmupExercises = (formData.getAll("warmupItem") as string[])
    .map((name, i) => ({
      workout_id: workout.id,
      section: "warmup",
      name,
      exercise_id: null,
      target_sets: 1,
      target_reps: warmupReps[i] || "",
      target_weight: "",
      target_percent: null,
      rest_seconds: null,
      is_timed: false,
      display_label: null,
      set_targets: null,
      order_index: i,
    }))
    .filter((ex) => ex.name.trim() !== "");

  const weightsNames = formData.getAll("weightsExercise") as string[];
  const weightsRest = formData.getAll("weightsRest") as string[];
  const weightsTimed = formData.getAll("weightsTimed") as string[];
  const weightsLabel = formData.getAll("weightsLabel") as string[];
  const weightsSetTargetsRaw = formData.getAll("weightsSetTargets") as string[];
  const exerciseIdByName = await resolveExerciseIds(supabase, weightsNames);
  const weightsExercises = weightsNames
    .map((name, i) => {
      const setTargets: { reps: string; weight: string; percent: string }[] = JSON.parse(
        weightsSetTargetsRaw[i] || "[]"
      );
      const first = setTargets[0];
      return {
        workout_id: workout.id,
        section: "weights",
        name,
        exercise_id: exerciseIdByName.get(name.trim()) ?? null,
        target_sets: setTargets.length || 1,
        target_reps: first?.reps || "",
        target_weight: first?.weight || "",
        target_percent: first?.percent ? parseFloat(first.percent) : null,
        rest_seconds: weightsRest[i] ? parseInt(weightsRest[i], 10) : null,
        is_timed: weightsTimed[i] === "true",
        display_label: weightsLabel[i] || null,
        set_targets: setTargets.length > 0 ? setTargets : null,
        order_index: i,
      };
    })
    .filter((ex) => ex.name.trim() !== "");

  const allExercises = [...warmupExercises, ...weightsExercises];
  if (allExercises.length > 0) {
    const { error: exercisesError } = await supabase
      .from("workout_exercises")
      .insert(allExercises);
    if (exercisesError) throw new Error(exercisesError.message);
  }

  const conditioningFormat = String(formData.get("conditioningFormat") || "").trim();
  if (conditioningFormat) {
    const conditioningName = String(formData.get("conditioningName") || "").trim();
    const timeCap = formData.get("conditioningTimeCap");
    const rounds = formData.get("conditioningRounds");
    const work = formData.get("conditioningWork");
    const rest = formData.get("conditioningRest");
    const notes = String(formData.get("conditioningNotes") || "").trim();

    const { data: block, error: blockError } = await supabase
      .from("conditioning_blocks")
      .insert({
        workout_id: workout.id,
        name: conditioningName || null,
        format: conditioningFormat,
        time_cap_minutes: timeCap ? parseInt(String(timeCap), 10) : null,
        rounds: rounds ? parseInt(String(rounds), 10) : null,
        work_seconds: work ? parseInt(String(work), 10) : null,
        rest_seconds: rest ? parseInt(String(rest), 10) : null,
        notes: notes || null,
      })
      .select("id")
      .single();
    if (blockError) throw new Error(blockError.message);

    const movementNames = formData.getAll("conditioningMovement") as string[];
    const movementRepsOrDistance = formData.getAll("conditioningMovementReps") as string[];
    const movements = movementNames
      .map((name, i) => ({
        conditioning_block_id: block.id,
        name,
        reps_or_distance: movementRepsOrDistance[i] || "",
        order_index: i,
      }))
      .filter((m) => m.name.trim() !== "");

    if (movements.length > 0) {
      const { error: movementsError } = await supabase
        .from("conditioning_movements")
        .insert(movements);
      if (movementsError) throw new Error(movementsError.message);
    }
  }

  revalidatePath("/dashboard");
}

// Attaches a conditioning block to whatever workout already exists for this
// program/date, creating a bare one if there isn't one yet — lets a coach
// assign conditioning on its own, without building out a full lifting day.
export async function addConditioning(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not logged in");

  const assignTo = String(formData.get("assignTo"));
  const workoutDate = String(formData.get("workoutDate"));
  const conditioningName = String(formData.get("conditioningName") || "").trim();
  const conditioningFormat = String(formData.get("conditioningFormat") || "").trim();
  if (!conditioningFormat) throw new Error("Format is required");

  const group = groupProgram(assignTo);

  const { data: program, error: programError } = group
    ? await supabase
        .from("programs")
        .upsert(
          { coach_id: user.id, track: group.id, name: group.name },
          { onConflict: "track" }
        )
        .select("id")
        .single()
    : await supabase
        .from("programs")
        .insert({ coach_id: user.id, athlete_id: assignTo, name: "Conditioning" })
        .select("id")
        .single();
  if (programError) throw new Error(programError.message);

  const { data: existingWorkout } = await supabase
    .from("workouts")
    .select("id")
    .eq("program_id", program.id)
    .eq("workout_date", workoutDate)
    .limit(1)
    .maybeSingle();

  let workoutId = existingWorkout?.id as string | undefined;
  if (!workoutId) {
    const { data: workout, error: workoutError } = await supabase
      .from("workouts")
      .insert({
        program_id: program.id,
        title: conditioningName || "Conditioning",
        workout_date: workoutDate,
      })
      .select("id")
      .single();
    if (workoutError) throw new Error(workoutError.message);
    workoutId = workout.id;
  }

  const timeCap = formData.get("conditioningTimeCap");
  const rounds = formData.get("conditioningRounds");
  const work = formData.get("conditioningWork");
  const rest = formData.get("conditioningRest");
  const notes = String(formData.get("conditioningNotes") || "").trim();

  const { data: block, error: blockError } = await supabase
    .from("conditioning_blocks")
    .insert({
      workout_id: workoutId,
      name: conditioningName || null,
      format: conditioningFormat,
      time_cap_minutes: timeCap ? parseInt(String(timeCap), 10) : null,
      rounds: rounds ? parseInt(String(rounds), 10) : null,
      work_seconds: work ? parseInt(String(work), 10) : null,
      rest_seconds: rest ? parseInt(String(rest), 10) : null,
      notes: notes || null,
    })
    .select("id")
    .single();
  if (blockError) throw new Error(blockError.message);

  const movementNames = formData.getAll("conditioningMovement") as string[];
  const movementRepsOrDistance = formData.getAll("conditioningMovementReps") as string[];
  const movements = movementNames
    .map((name, i) => ({
      conditioning_block_id: block.id,
      name,
      reps_or_distance: movementRepsOrDistance[i] || "",
      order_index: i,
    }))
    .filter((m) => m.name.trim() !== "");

  if (movements.length > 0) {
    const { error: movementsError } = await supabase
      .from("conditioning_movements")
      .insert(movements);
    if (movementsError) throw new Error(movementsError.message);
  }

  revalidatePath("/dashboard");
}

export async function logConditioning(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not logged in");

  const conditioningBlockId = String(formData.get("conditioningBlockId"));
  const result = String(formData.get("result") || "").trim();
  if (!result) return;

  const elapsedRaw = formData.get("elapsedSeconds");
  const elapsedSeconds = elapsedRaw ? parseInt(String(elapsedRaw), 10) : null;
  const sharedToLeaderboard = String(formData.get("sharedToLeaderboard")) === "true";

  const { error } = await supabase
    .from("conditioning_logs")
    .upsert(
      {
        conditioning_block_id: conditioningBlockId,
        athlete_id: user.id,
        result,
        elapsed_seconds: elapsedSeconds,
        shared_to_leaderboard: sharedToLeaderboard,
      },
      { onConflict: "conditioning_block_id,athlete_id" }
    );
  if (error) throw new Error(error.message);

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
  // Without these nothing would be saved, so fail loudly instead of silently.
  if (!formData.get("workoutExerciseId") || !(setCount > 0)) {
    throw new Error("Missing exercise or set count");
  }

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

export async function toggleSubstitute(exerciseId: string, substituteId: string, enabled: boolean) {
  const supabase = await createClient();

  if (enabled) {
    const { error } = await supabase
      .from("exercise_substitutes")
      .insert({ exercise_id: exerciseId, substitute_id: substituteId });
    if (error && error.code !== "23505") throw new Error(error.message);
  } else {
    const { error } = await supabase
      .from("exercise_substitutes")
      .delete()
      .eq("exercise_id", exerciseId)
      .eq("substitute_id", substituteId);
    if (error) throw new Error(error.message);
  }

  revalidatePath("/dashboard");
}

// Sets the how-to clip athletes see for a lift. An empty link removes it.
export async function setExerciseVideo(
  exerciseId: string,
  link: string
): Promise<{ error: string | null }> {
  const videoId = link.trim() ? parseYouTubeId(link) : null;
  if (link.trim() && !videoId) return { error: "That doesn't look like a YouTube link." };

  const supabase = await createClient();
  // Row level security skips rows silently, so check that one actually changed.
  const { data, error } = await supabase
    .from("exercises")
    .update({ youtube_video_id: videoId })
    .eq("id", exerciseId)
    .select("id");
  if (error || data.length === 0) return { error: "Couldn't save that video. Please try again." };

  revalidatePath("/dashboard", "layout");
  return { error: null };
}

export async function substituteExercise(
  workoutExerciseId: string,
  newExerciseId: string | null
): Promise<{ error: string | null }> {
  const supabase = await createClient();

  const { error } = await supabase.rpc("substitute_exercise", {
    target_workout_exercise_id: workoutExerciseId,
    new_exercise_id: newExerciseId,
  });
  if (error) return { error: error.message };

  revalidatePath("/dashboard");
  return { error: null };
}

// Copies a workout's warmup/weights/conditioning into a new workout dated
// today, then sends the athlete straight into it.
// Deletes a workout entirely (its exercises, conditioning block, logged sets
// and videos all cascade). RLS already limits this to a coach's own
// programs, and a group-track workout is one shared row — deleting it
// removes it for every athlete on that track in one step.
export async function deleteWorkout(formData: FormData) {
  const supabase = await createClient();
  const workoutId = String(formData.get("workoutId"));

  const { error } = await supabase.from("workouts").delete().eq("id", workoutId);
  if (error) throw new Error(error.message);

  revalidatePath("/dashboard");
}

// Updates a workout's details and replaces/syncs its warmup, weights and
// conditioning rows. Same reasoning as deleteWorkout: a group-track workout
// is one shared row, so editing it updates it for every athlete on that
// track at once — there's nothing to fan out.
export async function updateWorkout(formData: FormData) {
  const supabase = await createClient();
  const workoutId = String(formData.get("workoutId"));
  const title = String(formData.get("title"));
  const workoutDate = String(formData.get("workoutDate"));
  const notes = String(formData.get("notes") || "").trim();

  const { error: workoutError } = await supabase
    .from("workouts")
    .update({ title, workout_date: workoutDate, notes: notes || null })
    .eq("id", workoutId);
  if (workoutError) throw new Error(workoutError.message);

  const warmupIds = formData.getAll("warmupId") as string[];
  const warmupNames = formData.getAll("warmupItem") as string[];
  const warmupReps = formData.getAll("warmupReps") as string[];
  const warmupRows = warmupNames
    .map((name, i) => ({
      id: warmupIds[i] || null,
      name,
      reps: warmupReps[i] || "",
      order_index: i,
    }))
    .filter((r) => r.name.trim() !== "");

  const weightsIds = formData.getAll("weightsId") as string[];
  const weightsNames = formData.getAll("weightsExercise") as string[];
  const weightsLabel = formData.getAll("weightsLabel") as string[];
  const weightsRest = formData.getAll("weightsRest") as string[];
  const weightsTimed = formData.getAll("weightsTimed") as string[];
  const weightsSetTargetsRaw = formData.getAll("weightsSetTargets") as string[];
  const exerciseIdByName = await resolveExerciseIds(supabase, weightsNames);
  const weightsRows = weightsNames
    .map((name, i) => {
      const setTargets: { reps: string; weight: string; percent: string }[] = JSON.parse(
        weightsSetTargetsRaw[i] || "[]"
      );
      const first = setTargets[0];
      return {
        id: weightsIds[i] || null,
        name,
        exercise_id: exerciseIdByName.get(name.trim()) ?? null,
        target_sets: setTargets.length || 1,
        target_reps: first?.reps || "",
        target_weight: first?.weight || "",
        target_percent: first?.percent ? parseFloat(first.percent) : null,
        rest_seconds: weightsRest[i] ? parseInt(weightsRest[i], 10) : null,
        is_timed: weightsTimed[i] === "true",
        display_label: weightsLabel[i] || null,
        set_targets: setTargets.length > 0 ? setTargets : null,
        order_index: i,
      };
    })
    .filter((r) => r.name.trim() !== "");

  const { data: existingExercises } = await supabase
    .from("workout_exercises")
    .select("id")
    .eq("workout_id", workoutId);

  const keptIds = new Set(
    [...warmupRows, ...weightsRows].map((r) => r.id).filter((id): id is string => Boolean(id))
  );
  const idsToDelete = (existingExercises ?? [])
    .map((e) => e.id)
    .filter((id) => !keptIds.has(id));
  if (idsToDelete.length > 0) {
    await supabase.from("workout_exercises").delete().in("id", idsToDelete);
  }

  for (const row of warmupRows) {
    if (row.id) {
      await supabase
        .from("workout_exercises")
        .update({ name: row.name, target_reps: row.reps, order_index: row.order_index })
        .eq("id", row.id);
    } else {
      await supabase.from("workout_exercises").insert({
        workout_id: workoutId,
        section: "warmup",
        name: row.name,
        target_sets: 1,
        target_reps: row.reps,
        target_weight: "",
        order_index: row.order_index,
      });
    }
  }

  for (const row of weightsRows) {
    if (row.id) {
      await supabase
        .from("workout_exercises")
        .update({
          name: row.name,
          exercise_id: row.exercise_id,
          target_sets: row.target_sets,
          target_reps: row.target_reps,
          target_weight: row.target_weight,
          target_percent: row.target_percent,
          rest_seconds: row.rest_seconds,
          is_timed: row.is_timed,
          display_label: row.display_label,
          set_targets: row.set_targets,
          order_index: row.order_index,
        })
        .eq("id", row.id);
    } else {
      await supabase.from("workout_exercises").insert({
        workout_id: workoutId,
        section: "weights",
        name: row.name,
        exercise_id: row.exercise_id,
        target_sets: row.target_sets,
        target_reps: row.target_reps,
        target_weight: row.target_weight,
        target_percent: row.target_percent,
        rest_seconds: row.rest_seconds,
        is_timed: row.is_timed,
        display_label: row.display_label,
        set_targets: row.set_targets,
        order_index: row.order_index,
      });
    }
  }

  const conditioningBlockId = String(formData.get("conditioningBlockId") || "");
  const conditioningFormat = String(formData.get("conditioningFormat") || "").trim();
  const conditioningName = String(formData.get("conditioningName") || "").trim();
  const timeCap = formData.get("conditioningTimeCap");
  const rounds = formData.get("conditioningRounds");
  const work = formData.get("conditioningWork");
  const rest = formData.get("conditioningRest");
  const condNotes = String(formData.get("conditioningNotes") || "").trim();

  if (!conditioningFormat) {
    if (conditioningBlockId) {
      await supabase.from("conditioning_blocks").delete().eq("id", conditioningBlockId);
    }
  } else {
    let blockId = conditioningBlockId;
    const blockFields = {
      name: conditioningName || null,
      format: conditioningFormat,
      time_cap_minutes: timeCap ? parseInt(String(timeCap), 10) : null,
      rounds: rounds ? parseInt(String(rounds), 10) : null,
      work_seconds: work ? parseInt(String(work), 10) : null,
      rest_seconds: rest ? parseInt(String(rest), 10) : null,
      notes: condNotes || null,
    };

    if (!blockId) {
      // The client didn't think there was an existing block — double-check
      // before inserting, so a stale/missing hidden field on the form can
      // never create a duplicate block for a workout that already has one.
      const { data: existing } = await supabase
        .from("conditioning_blocks")
        .select("id")
        .eq("workout_id", workoutId)
        .order("created_at", { ascending: true })
        .limit(1);
      blockId = existing?.[0]?.id ?? "";
    }

    if (blockId) {
      await supabase.from("conditioning_blocks").update(blockFields).eq("id", blockId);
    } else {
      const { data: newBlock, error: blockError } = await supabase
        .from("conditioning_blocks")
        .insert({ workout_id: workoutId, ...blockFields })
        .select("id")
        .single();
      if (blockError) throw new Error(blockError.message);
      blockId = newBlock.id;
    }

    const movementIds = formData.getAll("movementId") as string[];
    const movementNames = formData.getAll("conditioningMovement") as string[];
    const movementReps = formData.getAll("conditioningMovementReps") as string[];
    const movementRows = movementNames
      .map((name, i) => ({
        id: movementIds[i] || null,
        name,
        reps_or_distance: movementReps[i] || "",
        order_index: i,
      }))
      .filter((m) => m.name.trim() !== "");

    const { data: existingMovements } = await supabase
      .from("conditioning_movements")
      .select("id")
      .eq("conditioning_block_id", blockId);

    const keptMovementIds = new Set(
      movementRows.map((m) => m.id).filter((id): id is string => Boolean(id))
    );
    const movementIdsToDelete = (existingMovements ?? [])
      .map((m) => m.id)
      .filter((id) => !keptMovementIds.has(id));
    if (movementIdsToDelete.length > 0) {
      await supabase.from("conditioning_movements").delete().in("id", movementIdsToDelete);
    }

    for (const m of movementRows) {
      if (m.id) {
        await supabase
          .from("conditioning_movements")
          .update({ name: m.name, reps_or_distance: m.reps_or_distance, order_index: m.order_index })
          .eq("id", m.id);
      } else {
        await supabase.from("conditioning_movements").insert({
          conditioning_block_id: blockId,
          name: m.name,
          reps_or_distance: m.reps_or_distance,
          order_index: m.order_index,
        });
      }
    }
  }

  revalidatePath("/dashboard");
  const returnTab = String(formData.get("returnTab") || "train");
  redirect(`/dashboard?tab=${returnTab}`);
}

export async function repeatWorkout(formData: FormData) {
  const supabase = await createClient();
  const workoutId = String(formData.get("workoutId"));
  const today = await getToday();

  const { data: newWorkoutId, error } = await supabase.rpc("repeat_workout", {
    source_workout_id: workoutId,
    target_date: today,
  });
  if (error) throw new Error(error.message);

  redirect(`/dashboard/play/${newWorkoutId}`);
}

// Upserts by date so re-posting the same day's devotional just updates it,
// rather than creating a duplicate.
export async function upsertDevotional(formData: FormData) {
  const supabase = await createClient();
  const devotionalDate = String(formData.get("devotionalDate"));
  const title = String(formData.get("title") || "").trim();
  const body = String(formData.get("body") || "").trim();
  if (!devotionalDate || !title || !body) return;

  const { error } = await supabase
    .from("devotionals")
    .upsert(
      { devotional_date: devotionalDate, title, body },
      { onConflict: "devotional_date" }
    );
  if (error) throw new Error(error.message);

  revalidatePath("/dashboard");
}
