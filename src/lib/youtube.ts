const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

// Pulls the video id out of whatever a coach pastes: a normal watch link, a
// youtu.be share link, a Short, or an embed link. Null if it isn't YouTube.
export function parseYouTubeId(input: string): string | null {
  const text = input.trim();
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^(www|m|music)\./, "");
  const [first, second] = url.pathname.split("/").filter(Boolean);
  let id: string | null | undefined;
  if (host === "youtu.be") {
    id = first;
  } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    id = ["shorts", "embed", "live"].includes(first) ? second : url.searchParams.get("v");
  }
  return id && VIDEO_ID.test(id) ? id : null;
}
