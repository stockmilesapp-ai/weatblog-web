import { Component, lazy, Suspense, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { Loader2, MessageCircle, Trash2 } from "lucide-react";
import { FirebaseError } from "firebase/app";
import { Avatar } from "@/shared/ui/Avatar";
import { addComment, deleteComment, loadComments, MAX_COMMENTS, type CommentAuthor, type PostComment } from "./comments";
import { sanitizeComment } from "./sanitizeComment";

// Post కింద comments. Button నొక్కినప్పుడే ఆ ఒక్క document చదువుతాం (1 read).
// చదవడం అందరికీ; రాయడం Google login తో. Editor విడి chunk: రాయడం మొదలుపెట్టినప్పుడే download.

const CommentEditor = lazy(() => import("./CommentEditor"));

export type CommentViewer = CommentAuthor & {
  isAdmin: boolean;
  /** blocked అయితే comment చేయలేడు */
  blocked: boolean;
};

type CommentsSectionProps = {
  postId: string;
  postOwnerUid: string;
  closed: boolean;
  /** null: login కాలేదు */
  viewer: CommentViewer | null;
  /** auth ఇంకా తెలియదు (page refresh) */
  authLoading: boolean;
  signingIn: boolean;
  onSignIn: () => void;
};

type Loaded = { status: "loading" } | { status: "ready"; comments: PostComment[] } | { status: "error" };

export function CommentsSection(props: CommentsSectionProps) {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState<Loaded>({ status: "loading" });

  async function load() {
    setLoaded({ status: "loading" });
    try {
      setLoaded({ status: "ready", comments: await loadComments(props.postId) });
    } catch (e) {
      console.error("loadComments failed", e);
      setLoaded({ status: "error" });
    }
  }

  if (!open) {
    return (
      <section aria-label="Comments" className="mx-auto w-full max-w-3xl border-t border-line pt-6">
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            void load();
          }}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-line px-4 py-2 text-sm font-semibold text-ink hover:border-brand hover:text-brand"
        >
          <MessageCircle className="size-4" aria-hidden="true" />
          Comments
        </button>
      </section>
    );
  }

  return (
    <section aria-labelledby="comments-title" className="mx-auto flex w-full max-w-3xl flex-col gap-5 border-t border-line pt-6">
      <h2 id="comments-title" className="flex items-center gap-2 text-xl font-bold">
        <MessageCircle className="size-5" aria-hidden="true" />
        Comments
        {loaded.status === "ready" && <span className="text-base font-normal text-muted">({loaded.comments.length})</span>}
      </h2>

      {loaded.status === "loading" && (
        <p className="flex items-center gap-2 text-sm text-muted" role="status">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Loading comments…
        </p>
      )}
      {loaded.status === "error" && (
        <p className="text-sm text-muted">
          Couldn't load comments.{" "}
          <button type="button" onClick={load} className="cursor-pointer text-brand underline">
            Try again
          </button>
        </p>
      )}
      {loaded.status === "ready" && (
        <Ready
          {...props}
          comments={loaded.comments}
          setComments={(update) =>
            setLoaded((prev) => (prev.status === "ready" ? { status: "ready", comments: update(prev.comments) } : prev))
          }
        />
      )}
    </section>
  );
}

function Ready({
  postId,
  postOwnerUid,
  closed,
  viewer,
  authLoading,
  signingIn,
  onSignIn,
  comments,
  setComments,
}: CommentsSectionProps & {
  comments: PostComment[];
  setComments: (update: (comments: PostComment[]) => PostComment[]) => void;
}) {
  const full = comments.length >= MAX_COMMENTS;
  const canModerate = !!viewer && (viewer.uid === postOwnerUid || viewer.isAdmin);

  async function submit(html: string) {
    if (!viewer) return;
    try {
      const { isAdmin: _a, blocked: _b, ...author } = viewer;
      const comment = await addComment(postId, author, html);
      setComments((list) => [comment, ...list]);
    } catch (e) {
      console.error("addComment failed", e);
      if (e instanceof FirebaseError && e.code === "permission-denied") {
        // ఈలోపు నిండిపోయిందా / close అయిందా: తాజా list చూపించి కారణం చెప్పడం
        const fresh = await loadComments(postId).catch(() => null);
        if (fresh) setComments(() => fresh);
        throw new Error(
          fresh && fresh.length >= MAX_COMMENTS
            ? "Comments are full for this post."
            : "Your comment couldn't be posted. Comments may be closed, or your account can't comment.",
        );
      }
      throw new Error("Couldn't post your comment. Check your connection and try again.");
    }
  }

  async function remove(comment: PostComment) {
    if (!window.confirm("Delete this comment?")) return;
    try {
      await deleteComment(postId, comment.id);
      setComments((list) => list.filter((c) => c.id !== comment.id));
    } catch (e) {
      console.error("deleteComment failed", e);
      window.alert("Couldn't delete the comment. Please try again.");
    }
  }

  return (
    <>
      {closed ? (
        <Notice>Comments are closed for this post.</Notice>
      ) : full ? (
        <Notice>Comments are full for this post ({MAX_COMMENTS}).</Notice>
      ) : authLoading ? null : !viewer ? (
        <div className="flex flex-col items-start gap-2 rounded-xl border border-line bg-surface p-4">
          <p className="text-sm text-muted">Sign in with Google to join the conversation.</p>
          <button
            type="button"
            onClick={onSignIn}
            disabled={signingIn}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-[light-dark(#747775,#8e918f)] bg-[light-dark(#ffffff,#131314)] px-4 text-sm font-medium text-[light-dark(#1f1f1f,#e3e3e3)] hover:shadow-md disabled:cursor-wait disabled:opacity-70"
          >
            {signingIn ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <GoogleG />}
            Continue with Google to comment
          </button>
          <PrivacyNote />
        </div>
      ) : viewer.blocked ? (
        <Notice>Your account can't comment right now.</Notice>
      ) : (
        <EditorBoundary>
          <Suspense
          fallback={
            <p className="flex items-center gap-2 text-sm text-muted" role="status">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Opening the editor…
            </p>
          }
        >
          <CommentEditor
            draftKey={`weatblog-comment-draft:${postId}`}
            onSubmit={submit}
            footer={
              <div className="flex min-w-0 flex-col gap-1">
                <span className="flex items-center gap-2 text-sm text-muted">
                  <Avatar name={viewer.name ?? ""} photo={viewer.photo} size="size-6" />
                  Commenting as <strong className="truncate text-ink">{viewer.name ?? "you"}</strong>
                </span>
                <PrivacyNote />
              </div>
            }
          />
          </Suspense>
        </EditorBoundary>
      )}

      {comments.length === 0 ? (
        <p className="text-sm text-muted">No comments yet. Be the first to share your thoughts.</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              canDelete={!!viewer && (viewer.uid === comment.uid || canModerate)}
              onDelete={() => remove(comment)}
            />
          ))}
        </ul>
      )}
    </>
  );
}

export function CommentItem({ comment, canDelete, onDelete }: { comment: PostComment; canDelete: boolean; onDelete: () => void }) {
  const name = comment.name ?? "Reader";
  return (
    <li className="flex gap-3">
      <Avatar name={name} photo={comment.photo} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
          {comment.handle ? (
            <Link to={`/@${comment.handle}`} className="font-semibold text-ink hover:text-brand">
              {name}
            </Link>
          ) : (
            <span className="font-semibold text-ink">{name}</span>
          )}
          {comment.handle && (
            <span className="rounded-full bg-brand/10 px-2 py-0.5 text-xs font-semibold text-brand">Writer</span>
          )}
          <time
            dateTime={comment.at?.toISOString()}
            title={comment.at?.toLocaleString()}
            className="text-xs text-muted"
          >
            {timeAgo(comment.at)}
          </time>
          {canDelete && (
            <button
              type="button"
              onClick={onDelete}
              aria-label="Delete comment"
              title="Delete comment"
              className="ms-auto cursor-pointer rounded p-1 text-muted hover:bg-page hover:text-danger"
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
        <div
          className="comment-body prose prose-theme mt-1 max-w-none text-base leading-relaxed break-words [&_ol]:my-1 [&_p]:my-1 [&_ul]:my-1"
          // మళ్ళీ శుభ్రం: Firestore లో ఎవరు ఏం పెట్టినా readers కి చేరదు
          dangerouslySetInnerHTML={{ __html: sanitizeComment(comment.html) }}
        />
      </div>
    </li>
  );
}

/** Editor లో ఏదైనా తప్పు జరిగినా post page మొత్తం పోకూడదు: ఇక్కడే message */
class EditorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.error("comment editor failed", error);
  }
  render() {
    return this.state.failed ? (
      <Notice>The comment box couldn't open. Please refresh the page and try again.</Notice>
    ) : (
      this.props.children
    );
  }
}

function Notice({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl border border-line bg-surface px-4 py-3 text-sm text-muted">{children}</p>;
}

function PrivacyNote() {
  return (
    <p className="text-xs text-muted">
      Your Google name and photo appear with your comment. Your email is never shown or shared.{" "}
      <Link to="/privacy" className="underline hover:text-ink">
        Privacy
      </Link>
    </p>
  );
}

const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });

function timeAgo(date: Date | null) {
  if (!date) return "";
  const seconds = Math.round((date.getTime() - Date.now()) / 1000);
  const steps: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31_536_000],
    ["month", 2_592_000],
    ["week", 604_800],
    ["day", 86_400],
    ["hour", 3_600],
    ["minute", 60],
  ];
  for (const [unit, size] of steps) {
    if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit);
  }
  return "just now";
}

function GoogleG() {
  return (
    <svg viewBox="0 0 48 48" className="size-4" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}
