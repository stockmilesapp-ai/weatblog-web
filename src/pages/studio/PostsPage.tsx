import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Code2, ExternalLink, FileText, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { useAuthStore } from "@/app/store/useAuthStore";
import { getAccount } from "@/features/account/account";
import {
  cleanupAbandonedDrafts,
  deletePost,
  listMyPosts,
  type Post,
} from "@/features/posts/posts";
import { FirestoreImg } from "@/features/images/FirestoreImg";
import { AlertMsg } from "@/shared/ui/fields/AlertMsg";
import { Button } from "@/shared/ui/fields/Button";
import { buttonClasses, buttonIconSize } from "@/shared/ui/fields/buttonClasses";

// ఒక session లో ఒక్కసారే: పాత drafts లో వాడని images శుభ్రం
let cleanupStarted = false;

export default function PostsPage() {
  const uid = useAuthStore((state) => state.user?.uid);
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [handle, setHandle] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    if (!uid) return;
    let active = true;
    Promise.all([listMyPosts(uid), getAccount(uid)])
      .then(([list, account]) => {
        if (!active) return;
        setPosts(list);
        setHandle(account?.handle ?? null);
      })
      .catch((e: unknown) => {
        console.error("listMyPosts failed", e);
        if (!active) return;
        setError("Couldn't load your posts. Check your connection and try again.");
        setPosts([]);
      });
    if (!cleanupStarted) {
      cleanupStarted = true;
      cleanupAbandonedDrafts(uid).catch((e) => console.warn("Draft cleanup skipped", e));
    }
    return () => {
      active = false;
    };
  }, [uid]);

  async function remove(post: Post) {
    const name = post.title || "this untitled post";
    if (!window.confirm(`Delete "${name}"? Its images are deleted too. This can't be undone.`)) return;
    setDeleting(post.id);
    try {
      await deletePost(post);
      setPosts((list) => list?.filter((p) => p.id !== post.id) ?? null);
    } catch (e) {
      console.error("deletePost failed", e);
      setError("Couldn't delete the post. Please try again.");
    } finally {
      setDeleting(null);
    }
  }

  return (
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Posts</h1>
        {/* వేరే page కి వెళ్తుంది కాబట్టి <Link>, button లా కనిపించడానికి buttonClasses */}
        <div className="flex gap-2">
          {/* Code: Monaco + Tailwind (సొంత design). Write: సాధారణ editor */}
          <Link to="new?format=html" className={buttonClasses({ size: "sm", variant: "outline" })}>
            <Code2 className={buttonIconSize.sm} aria-hidden="true" />
            Code post
          </Link>
          <Link to="new" className={buttonClasses({ size: "sm" })}>
            <Plus className={buttonIconSize.sm} aria-hidden="true" />
            New post
          </Link>
        </div>
      </div>

      {error && <AlertMsg kind="error" onDismiss={() => setError(null)}>{error}</AlertMsg>}

      {posts === null ? (
        <div className="flex justify-center py-16" role="status">
          <Loader2 className="size-6 animate-spin text-muted" aria-hidden="true" />
          <span className="sr-only">Loading posts…</span>
        </div>
      ) : posts.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-line py-16 text-center">
          <FileText className="size-8 text-muted" aria-hidden="true" />
          <p className="text-muted">No posts yet. Your first story starts here.</p>
          <Link to="new" className={buttonClasses({ size: "sm", variant: "outline" })}>
            Write a post
          </Link>
        </div>
      ) : (
        <ul className="flex flex-col divide-y divide-line rounded-xl border border-line bg-surface">
          {posts.map((post) => {
            const viewUrl =
              post.status === "published" && post.slug && handle ? `/@${handle}/${post.slug}` : null;
            return (
              <li key={post.id} className="flex items-center gap-4 p-3 sm:p-4">
                <Link
                  to={`${post.id}/edit`}
                  className="hidden size-16 shrink-0 overflow-hidden rounded-lg bg-page sm:block"
                  tabIndex={-1}
                  aria-hidden="true"
                >
                  {post.coverImageId && (
                    <FirestoreImg id={post.coverImageId} small alt="" className="size-full object-cover" />
                  )}
                </Link>
                <div className="min-w-0 flex-1">
                  <Link to={`${post.id}/edit`} className="line-clamp-1 font-semibold hover:text-brand">
                    {post.title || <span className="text-muted italic">Untitled</span>}
                  </Link>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                    <span
                      className={`rounded-full px-2 py-0.5 font-semibold ${
                        post.status === "published" ? "bg-success/15 text-success" : "bg-line"
                      }`}
                    >
                      {post.status === "published" ? "Published" : "Draft"}
                    </span>
                    {post.format === "html" && <span className="rounded-full bg-info/10 px-2 py-0.5 font-semibold text-info">Code</span>}
                    {post.updatedAt && <span>Edited {post.updatedAt.toLocaleDateString()}</span>}
                    <span>· {post.wordCount} words</span>
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {viewUrl && (
                    <Link
                      to={viewUrl}
                      target="_blank"
                      aria-label="View post"
                      title="View"
                      className={buttonClasses({ variant: "ghost", size: "sm", iconOnly: true })}
                    >
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                    </Link>
                  )}
                  <Link
                    to={`${post.id}/edit`}
                    aria-label="Edit post"
                    title="Edit"
                    className={buttonClasses({ variant: "ghost", size: "sm", iconOnly: true })}
                  >
                    <Pencil className="size-3.5" aria-hidden="true" />
                  </Link>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={Trash2}
                    aria-label="Delete post"
                    title="Delete"
                    loading={deleting === post.id}
                    onClick={() => void remove(post)}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
