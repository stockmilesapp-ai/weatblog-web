import type { Post } from "./posts";

export type SaveState = "idle" | "saving" | "error";

// Editor పైన: Draft / Published badge + ఇప్పుడు ఏం జరుగుతోంది
export function SaveStatus({
  state,
  dirty,
  post,
  pending,
  failed,
}: {
  state: SaveState;
  dirty: boolean;
  post: Post | null;
  pending: number;
  failed: number;
}) {
  let text: string;
  if (state === "saving") text = "Saving…";
  else if (pending) text = `Uploading ${pending} image${pending === 1 ? "" : "s"}…`;
  else if (failed) text = "Image upload failed";
  else if (dirty) text = post?.status === "published" ? "Unpublished changes" : "Unsaved changes";
  else if (post?.updatedAt)
    text = `Saved ${post.updatedAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`;
  else text = "New post";

  return (
    <p className="flex items-center gap-2 text-xs text-muted" role="status" aria-live="polite">
      <span
        className={`rounded-full px-2 py-0.5 font-semibold ${
          post?.status === "published" ? "bg-success/15 text-success" : "bg-line text-muted"
        }`}
      >
        {post?.status === "published" ? "Published" : "Draft"}
      </span>
      {text}
    </p>
  );
}
