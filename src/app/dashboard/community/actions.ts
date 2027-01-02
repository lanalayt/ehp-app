"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const BOARDS = ["everyone", "coach_only", "built", "train"];

export async function createPost(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not logged in");

  const board = String(formData.get("board") || "");
  const body = String(formData.get("body") || "").trim();
  const imageUrl = String(formData.get("imageUrl") || "").trim();
  if (!BOARDS.includes(board) || !body) return;

  // RLS blocks athletes posting to coach_only — this just surfaces that
  // clearly instead of a silent no-op.
  const { error } = await supabase
    .from("community_posts")
    .insert({ author_id: user.id, board, body, image_url: imageUrl || null });
  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/community");
}

export async function deletePost(formData: FormData) {
  const supabase = await createClient();
  const postId = String(formData.get("postId"));

  const { error } = await supabase.from("community_posts").delete().eq("id", postId);
  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/community");
}

export async function createComment(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not logged in");

  const postId = String(formData.get("postId"));
  const body = String(formData.get("body") || "").trim();
  if (!body) return;

  const { error } = await supabase
    .from("community_comments")
    .insert({ post_id: postId, author_id: user.id, body });
  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/community");
}

export async function deleteComment(formData: FormData) {
  const supabase = await createClient();
  const commentId = String(formData.get("commentId"));

  const { error } = await supabase.from("community_comments").delete().eq("id", commentId);
  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/community");
}

export async function toggleLike(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not logged in");

  const postId = String(formData.get("postId"));
  const liked = String(formData.get("liked")) === "true";

  if (liked) {
    await supabase
      .from("community_likes")
      .delete()
      .eq("post_id", postId)
      .eq("user_id", user.id);
  } else {
    await supabase.from("community_likes").insert({ post_id: postId, user_id: user.id });
  }

  revalidatePath("/dashboard/community");
}

export async function toggleCommentLike(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not logged in");

  const commentId = String(formData.get("commentId"));
  const liked = String(formData.get("liked")) === "true";

  if (liked) {
    await supabase
      .from("community_comment_likes")
      .delete()
      .eq("comment_id", commentId)
      .eq("user_id", user.id);
  } else {
    await supabase
      .from("community_comment_likes")
      .insert({ comment_id: commentId, user_id: user.id });
  }

  revalidatePath("/dashboard/community");
}
