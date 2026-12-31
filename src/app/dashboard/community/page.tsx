import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import CommunityCompose from "./community-compose";
import CommunityPost from "./community-post";

const BOARDS = [
  { id: "everyone", label: "Everyone" },
  { id: "coach_only", label: "Coach Only" },
  { id: "built", label: "Built" },
  { id: "train", label: "Train" },
];

type PostRow = {
  id: string;
  author_id: string;
  body: string;
  created_at: string;
  profiles: { full_name: string | null; role: string } | null;
};

type CommentRow = {
  id: string;
  post_id: string;
  author_id: string;
  body: string;
  created_at: string;
  profiles: { full_name: string | null } | null;
};

export default async function CommunityPage({
  searchParams,
}: {
  searchParams: Promise<{ board?: string }>;
}) {
  const { board: requestedBoard } = await searchParams;
  const board = BOARDS.some((b) => b.id === requestedBoard) ? requestedBoard! : "everyone";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  const isCoach = profile?.role === "coach";

  const { data: posts, error: postsError } = await supabase
    .from("community_posts")
    .select(
      "id, author_id, body, created_at, profiles!community_posts_author_id_fkey(full_name, role)"
    )
    .eq("board", board)
    .order("created_at", { ascending: false })
    .overrideTypes<PostRow[], { merge: false }>();

  if (postsError) {
    console.error("community_posts select failed:", postsError);
  }

  const postIds = (posts ?? []).map((p) => p.id);

  const [{ data: likes }, { data: comments }] = await Promise.all([
    postIds.length
      ? supabase.from("community_likes").select("post_id, user_id").in("post_id", postIds)
      : Promise.resolve({ data: [] as { post_id: string; user_id: string }[] }),
    postIds.length
      ? supabase
          .from("community_comments")
          .select(
            "id, post_id, author_id, body, created_at, profiles!community_comments_author_id_fkey(full_name)"
          )
          .in("post_id", postIds)
          .order("created_at")
          .overrideTypes<CommentRow[], { merge: false }>()
      : Promise.resolve({ data: [] as CommentRow[] }),
  ]);

  const canPost = board !== "coach_only" || isCoach;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-2">
        {BOARDS.map((b) => (
          <Link
            key={b.id}
            href={`/dashboard/community?board=${b.id}`}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${
              board === b.id
                ? "border-gold bg-gold/15 text-gold"
                : "border-stone-700 text-stone-400 hover:border-gold hover:text-gold"
            }`}
          >
            {b.label}
          </Link>
        ))}
      </div>

      {canPost ? (
        <CommunityCompose board={board} />
      ) : (
        <p className="rounded-2xl border border-stone-800 bg-stone-900 p-4 text-sm text-stone-400">
          Only your coach can post here — everyone can read and comment.
        </p>
      )}

      {postsError && (
        <p className="rounded-2xl border border-red-900 bg-red-950/50 p-4 text-sm text-red-300">
          Couldn&apos;t load posts: {postsError.message}
        </p>
      )}

      {!postsError && (posts ?? []).length === 0 && (
        <p className="rounded-2xl border border-stone-800 bg-stone-900 p-6 text-center text-sm text-stone-400">
          Nothing posted here yet.
        </p>
      )}

      <div className="flex flex-col gap-4">
        {(posts ?? []).map((post) => {
          const postLikes = (likes ?? []).filter((l) => l.post_id === post.id);
          const postComments = (comments ?? [])
            .filter((c) => c.post_id === post.id)
            .map((c) => ({
              id: c.id,
              authorName: c.profiles?.full_name ?? "Athlete",
              body: c.body,
              createdAt: c.created_at,
              canDelete: c.author_id === user.id || isCoach,
            }));

          return (
            <CommunityPost
              key={post.id}
              postId={post.id}
              authorName={post.profiles?.full_name ?? "Athlete"}
              authorRole={post.profiles?.role ?? "athlete"}
              body={post.body}
              createdAt={post.created_at}
              likeCount={postLikes.length}
              likedByMe={postLikes.some((l) => l.user_id === user.id)}
              comments={postComments}
              canDelete={post.author_id === user.id || isCoach}
            />
          );
        })}
      </div>
    </div>
  );
}
