import { useEffect } from "react";
import { Link, useSearchParams } from "react-router";
import { X } from "lucide-react";
import { LoadMore } from "@/features/feed/LoadMore";
import { PostCard, PostCardSkeleton } from "@/features/feed/PostCard";
import { useFeedStore } from "@/features/feed/useFeedStore";
import { toTag } from "@/features/posts/postFields";
import { Button } from "@/shared/ui/fields/Button";

// Home: అందరి writers published posts, కొత్తవి ముందు. ?tag=finance తో ఆ topic మాత్రమే.
// Pagination: Firestore cursor ("Load more"), page numbers కాదు (ముందు pages reads వృథా).
export default function HomePage() {
  const [params] = useSearchParams();
  const tag = toTag(params.get("tag") ?? "") || null;
  const { tag: feedTag, posts, writers, status, hasMore, loadingMore, open, loadMore, retry } =
    useFeedStore();

  useEffect(() => {
    open(tag);
  }, [open, tag]);

  useEffect(() => {
    document.title = tag ? `#${tag} · WeAtBlog` : "WeAtBlog";
  }, [tag]);

  const loading = feedTag !== tag || status === "loading" || status === "idle";

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold sm:text-4xl">
          {tag ? `#${tag}` : "Latest stories"}
        </h1>
        <p className="text-muted">
          {tag ? (
            <Link to="/" className="inline-flex items-center gap-1 text-brand hover:underline">
              <X className="size-3.5" aria-hidden="true" />
              Show all stories
            </Link>
          ) : (
            "Fresh writing from WeAtBlog writers."
          )}
        </p>
      </header>

      {loading ? (
        <div className="flex flex-col gap-4" role="status" aria-label="Loading stories">
          {[0, 1, 2, 3].map((i) => (
            <PostCardSkeleton key={i} />
          ))}
        </div>
      ) : status === "error" || status === "building" ? (
        <div className="flex flex-col items-start gap-3">
          <p className="text-muted">
            {status === "building"
              ? "Stories are being set up. Please try again in a few minutes."
              : "Couldn't load stories. Check your connection."}
          </p>
          <Button variant="outline" onClick={retry}>
            Try again
          </Button>
        </div>
      ) : posts.length === 0 ? (
        <p className="text-muted">{tag ? `No stories tagged #${tag} yet.` : "No stories published yet."}</p>
      ) : (
        <>
          <ul className="flex flex-col gap-4">
            {posts.map((post) => {
              const writer = writers.get(post.ownerUid);
              return (
                writer && (
                  <li key={post.id}>
                    <PostCard
                      post={post}
                      writer={writer}
                      showAuthor
                      tagHref={(t) => `/?tag=${encodeURIComponent(t)}`}
                    />
                  </li>
                )
              );
            })}
          </ul>
          <LoadMore hasMore={hasMore} loading={loadingMore} onLoadMore={loadMore} />
        </>
      )}
    </section>
  );
}
