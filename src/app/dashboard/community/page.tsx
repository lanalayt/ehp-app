import Image from "next/image";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import CircleTabs from "../circle-tabs";
import CommunityCompose from "./community-compose";
import CommunityPost from "./community-post";

// The real EHP logo, recolored to the app's gold/cream scheme with
// "ATHLETE" cropped off — see public/ehp-mark.png.
function EHPMark() {
  return <Image src="/ehp-mark.png" alt="EHP" fill className="object-contain p-2.5" />;
}

// object-contain so the whole logo (icon + wordmark) is visible, shrunk to
// fit inside the circle rather than cropped.
function BuiltLogo() {
  return (
    <Image
      src="/programs/built.png"
      alt="Built"
      fill
      className="object-contain p-2"
    />
  );
}

function TrainLogo() {
  return (
    <Image
      src="/programs/train.png"
      alt="Train"
      fill
      className="object-contain p-2"
    />
  );
}

// The Contend Daily logo — see public/contend-mark.png.
function ContendLogo() {
  return (
    <Image
      src="/contend-mark.png"
      alt="Contend"
      fill
      className="object-contain p-0.5"
    />
  );
}

const BOARDS = [
  { id: "coach_only", label: "Contend", icon: ContendLogo },
  { id: "everyone", label: "Everyone", icon: EHPMark },
  { id: "built", label: "Built", icon: BuiltLogo },
  { id: "train", label: "Train", icon: TrainLogo },
];

type PostRow = {
  id: string;
  author_id: string;
  body: string;
  image_url: string | null;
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
      "id, author_id, body, image_url, created_at, profiles!community_posts_author_id_fkey(full_name, role)"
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

  const commentIds = (comments ?? []).map((c) => c.id);
  const { data: commentLikes } = commentIds.length
    ? await supabase
        .from("community_comment_likes")
        .select("comment_id, user_id")
        .in("comment_id", commentIds)
    : { data: [] as { comment_id: string; user_id: string }[] };

  const canPost = board !== "coach_only" || isCoach;

  return (
    <div className="flex flex-col gap-5">
      <CircleTabs
        active={board}
        fit
        items={BOARDS.map((b) => ({
          key: b.id,
          label: b.label,
          icon: b.icon,
          href: `/dashboard/community?board=${b.id}`,
        }))}
      />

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
            .map((c) => {
              const cLikes = (commentLikes ?? []).filter((l) => l.comment_id === c.id);
              return {
                id: c.id,
                authorName: c.profiles?.full_name ?? "Athlete",
                body: c.body,
                createdAt: c.created_at,
                canDelete: c.author_id === user.id || isCoach,
                likeCount: cLikes.length,
                likedByMe: cLikes.some((l) => l.user_id === user.id),
              };
            });

          return (
            <CommunityPost
              key={post.id}
              postId={post.id}
              authorName={post.profiles?.full_name ?? "Athlete"}
              authorRole={post.profiles?.role ?? "athlete"}
              body={post.body}
              imageUrl={post.image_url}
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
