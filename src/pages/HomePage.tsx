import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { X } from "lucide-react";
import { LoadMore } from "@/features/feed/LoadMore";
import { PostCard, PostCardSkeleton } from "@/features/feed/PostCard";
import { feedKey, useFeedStore } from "@/features/feed/useFeedStore";
import { CategoryFilter } from "@/features/feed/CategoryFilter";
import { categoryLabel, readCategories, toTag } from "@/features/posts/postFields";
import { listCategories } from "@/features/posts/posts";
import { Button } from "@/shared/ui/fields/Button";

// Home: అందరి writers published posts, కొత్తవి ముందు. ?tag=finance తో ఆ topic మాత్రమే,
// ?cat=farming,devotional తో ఆ categories మాత్రమే (dropdown, ఒకటి కంటే ఎక్కువ ఎంచుకోవచ్చు).
// Pagination: Firestore cursor ("Load more"), page numbers కాదు (ముందు pages reads వృథా).
export default function HomePage() {
  const [params, setParams] = useSearchParams();
  const tag = toTag(params.get("tag") ?? "") || null;
  const catParam = params.get("cat");
  const query = useMemo(() => ({ tag, categories: readCategories(catParam) }), [tag, catParam]);
  const { key, posts, writers, status, hasMore, loadingMore, open, loadMore, retry } = useFeedStore();
  const [allCategories, setAllCategories] = useState<string[]>([]);

  useEffect(() => {
    open(query);
  }, [open, query]);

  useEffect(() => {
    listCategories().then(setAllCategories, () => setAllCategories([]));
  }, []);

  const picked = query.categories;
  const heading = tag
    ? `#${tag}`
    : picked.length
      ? picked.map(categoryLabel).join(" · ")
      : "Latest stories";

  useEffect(() => {
    document.title = heading === "Latest stories" ? "WeAtBlog" : `${heading} · WeAtBlog`;
  }, [heading]);

  function changeCategories(next: string[]) {
    const search = new URLSearchParams(params);
    if (next.length) search.set("cat", [...next].sort().join(","));
    else search.delete("cat");
    setParams(search, { preventScrollReset: true });
  }

  // URL లో ఉండి list లో లేనివి (ఇంకా register కానివి) కూడా dropdown లో
  const options = [...new Set([...allCategories, ...picked])].sort().map((c): [string, null] => [c, null]);

  const loading = key !== feedKey(query) || status === "loading" || status === "idle";
  const filtered = !!tag || picked.length > 0;

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold sm:text-4xl">
          {heading}
        </h1>
        <p className="text-muted">
          {filtered ? (
            <Link to="/" className="inline-flex items-center gap-1 text-brand hover:underline">
              <X className="size-3.5" aria-hidden="true" />
              Show all stories
            </Link>
          ) : (
            "Fresh writing from WeAtBlog writers."
          )}
        </p>
      </header>

      <CategoryFilter options={options} selected={picked} onChange={changeCategories} />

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
        <p className="text-muted">
          {tag ? `No stories tagged #${tag} yet.` : picked.length ? "No stories in these categories yet." : "No stories published yet."}
        </p>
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
