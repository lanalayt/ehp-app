"use client";

import { useState } from "react";
import Image from "next/image";
import { MessageCircle, Trash2 } from "lucide-react";
import { formatDate } from "@/lib/dates";
import LatinCross from "../latin-cross";
import {
  createComment,
  deleteComment,
  deletePost,
  toggleCommentLike,
  toggleLike,
} from "./actions";

type Comment = {
  id: string;
  authorName: string;
  body: string;
  createdAt: string;
  canDelete: boolean;
  likeCount: number;
  likedByMe: boolean;
};

export default function CommunityPost({
  postId,
  authorName,
  authorRole,
  body,
  imageUrl,
  createdAt,
  likeCount,
  likedByMe,
  comments,
  canDelete,
}: {
  postId: string;
  authorName: string;
  authorRole: string;
  body: string;
  imageUrl: string | null;
  createdAt: string;
  likeCount: number;
  likedByMe: boolean;
  comments: Comment[];
  canDelete: boolean;
}) {
  const [showComments, setShowComments] = useState(false);

  return (
    <div className="rounded-2xl border border-stone-800 bg-stone-900 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold/15 text-sm font-semibold text-gold">
            {authorName.charAt(0).toUpperCase()}
          </span>
          <div>
            <p className="flex items-center gap-1.5 text-sm font-semibold text-cream">
              {authorName}
              {authorRole === "coach" && (
                <span className="rounded-full bg-gold/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gold">
                  Coach
                </span>
              )}
            </p>
            <p className="text-xs text-stone-500">
              {formatDate(createdAt.slice(0, 10), { month: "short", day: "numeric" })}
            </p>
          </div>
        </div>
        {canDelete && (
          <form action={deletePost}>
            <input type="hidden" name="postId" value={postId} />
            <button
              type="submit"
              aria-label="Delete post"
              className="text-stone-600 transition hover:text-red-400"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </form>
        )}
      </div>

      <p className="mt-3 whitespace-pre-wrap text-sm text-stone-200">{body}</p>

      {imageUrl && (
        <div className="relative mt-3 aspect-video w-full overflow-hidden rounded-lg border border-stone-800">
          <Image src={imageUrl} alt="Attached photo" fill className="object-cover" />
        </div>
      )}

      <div className="mt-3 flex items-center gap-4">
        <form action={toggleLike}>
          <input type="hidden" name="postId" value={postId} />
          <input type="hidden" name="liked" value={String(likedByMe)} />
          <button
            type="submit"
            className={`flex items-center gap-1.5 text-sm font-medium transition ${
              likedByMe ? "text-gold" : "text-stone-400 hover:text-gold"
            }`}
          >
            <LatinCross className="h-4 w-4" />
            {likeCount > 0 && likeCount}
          </button>
        </form>
        <button
          type="button"
          onClick={() => setShowComments((s) => !s)}
          className="flex items-center gap-1.5 text-sm font-medium text-stone-400 transition hover:text-gold"
        >
          <MessageCircle className="h-4 w-4" />
          {comments.length > 0 ? `${comments.length} comment${comments.length === 1 ? "" : "s"}` : "Comment"}
        </button>
      </div>

      {showComments && (
        <div className="mt-4 flex flex-col gap-3 border-t border-stone-800 pt-4">
          {comments.map((c) => (
            <div key={c.id} className="flex items-start justify-between gap-2 text-sm">
              <div>
                <p>
                  <span className="font-semibold text-cream">{c.authorName}</span>{" "}
                  <span className="text-stone-300">{c.body}</span>
                </p>
                <form action={toggleCommentLike} className="mt-1">
                  <input type="hidden" name="commentId" value={c.id} />
                  <input type="hidden" name="liked" value={String(c.likedByMe)} />
                  <button
                    type="submit"
                    className={`flex items-center gap-1 text-xs font-medium transition ${
                      c.likedByMe ? "text-gold" : "text-stone-500 hover:text-gold"
                    }`}
                  >
                    <LatinCross className="h-3 w-3" />
                    {c.likeCount > 0 && c.likeCount}
                  </button>
                </form>
              </div>
              {c.canDelete && (
                <form action={deleteComment}>
                  <input type="hidden" name="commentId" value={c.id} />
                  <button
                    type="submit"
                    aria-label="Delete comment"
                    className="shrink-0 text-stone-600 transition hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </form>
              )}
            </div>
          ))}

          <form action={createComment} className="flex gap-2">
            <input type="hidden" name="postId" value={postId} />
            <input
              type="text"
              name="body"
              placeholder="Write a comment..."
              autoComplete="off"
              className="flex-1 rounded-full border border-stone-700 bg-black px-3 py-1.5 text-sm text-cream outline-none placeholder:text-stone-600 focus:border-gold"
            />
            <button
              type="submit"
              className="shrink-0 rounded-full bg-gold px-3 py-1.5 text-xs font-semibold text-black transition hover:brightness-110"
            >
              Post
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
