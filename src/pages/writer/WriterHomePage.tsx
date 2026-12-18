import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router";
import { toHandle } from "@/features/writers/handle";
import { getWriter, listPublishedPosts, type Post, type Writer } from "@/features/posts/posts";
import { PostCard, PostCardSkeleton } from "@/features/feed/PostCard";
import { Pagination } from "@/features/feed/Pagination";
import { WriterFilters } from "@/features/feed/WriterFilters";
import { CategoryFilter } from "@/features/feed/CategoryFilter";
import {
  NO_FILTERS,
  applyFilters,
  facets,
  hasFilters,
  paginate,
  readFilters,
  toSearch,
  type PostFilters,
} from "@/features/feed/postFilters";
import NotFoundPage from "@/pages/NotFoundPage";
import { Button } from "@/shared/ui/fields/Button";

type Blog = { writer: Writer | null; posts: Post[] };
type Loaded = { handle: string; blog?: Blog; error?: boolean };

// Post చదివి Back వస్తే మళ్ళీ download వద్దు (5 నిమిషాలు). ScrollRestoration అదే చోటికి.
const CACHE_MS = 5 * 60 * 1000;
const blogCache = new Map<string, { at: number; blog: Promise<Blog> }>();

function loadBlog(handle: string) {
  const hit = blogCache.get(handle);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.blog;
  const blog = (async () => {
    const writer = await getWriter(handle);
    return { writer, posts: writer ? await listPublishedPosts(writer.uid) : [] };
  })();
  blog.catch(() => blogCache.delete(handle));
  blogCache.set(handle, { at: Date.now(), blog });
  return blog;
}

// /@handle: ఆ writer published posts. అన్నీ ఒకేసారి load,
// filters / sort / pages browser లోనే, URL లో (?q=&year=&type=&tag=&sort=&page=)
export default function WriterHomePage() {
  const handle = toHandle(useParams().handle);
  const [params, setParams] = useSearchParams();
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    if (!handle) return;
    let active = true;
    loadBlog(handle).then(
      (blog) => active && setLoaded({ handle, blog }),
      (e: unknown) => {
        console.error("writer page failed", e);
        if (active) setLoaded({ handle, error: true });
      },
    );
    return () => {
      active = false;
    };
  }, [handle]);

  const filters = useMemo(() => readFilters(params), [params]);

  const changeFilters = useCallback(
    (next: Partial<PostFilters>, { replace = false } = {}) => {
      setParams(new URLSearchParams(toSearch({ ...readFilters(params), ...next, page: 1 })), {
        replace,
        preventScrollReset: true,
      });
    },
    [params, setParams],
  );

  const current = loaded?.handle === handle ? loaded : null;
  const posts = current?.blog?.posts;

  const view = useMemo(() => {
    if (!posts) return null;
    const filtered = applyFilters(posts, filters);
    return { facets: facets(posts), filtered, ...paginate(filtered, filters.page) };
  }, [posts, filters]);

  useEffect(() => {
    const writer = current?.blog?.writer;
    if (writer) document.title = `${writer.displayName ?? `@${handle}`} · WeAtBlog`;
  }, [current, handle]);

  if (!current) {
    return (
      <div className="flex flex-col gap-4" role="status" aria-label="Loading stories">
        {[0, 1, 2].map((i) => (
          <PostCardSkeleton key={i} />
        ))}
      </div>
    );
  }
  if (current.error) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-muted">Couldn't load this blog. Please try again.</p>
        <Button variant="outline" onClick={() => window.location.reload()}>
          Reload
        </Button>
      </div>
    );
  }
  const writer = current.blog?.writer;
  if (!writer || !view) return <NotFoundPage />;

  const total = current.blog!.posts.length;
  const active = hasFilters(filters);
  const pageHref = (page: number) => toSearch({ ...filters, page }) || "?";
  const tagHref = (tag: string) => toSearch({ ...NO_FILTERS, tag });

  return (
    <section className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        {writer.photoURL && (
          <img
            src={writer.photoURL}
            alt=""
            referrerPolicy="no-referrer"
            className="size-14 rounded-full object-cover"
          />
        )}
        <div>
          <h1 className="text-2xl font-bold">{writer.displayName ?? `@${writer.handle}`}</h1>
          <p className="text-sm text-muted">
            {total} {total === 1 ? "story" : "stories"}
          </p>
        </div>
      </div>

      {total === 0 ? (
        <p className="text-muted">No stories published yet.</p>
      ) : (
        <>
          {/* రెండు కంటే ఎక్కువ categories ఉంటేనే: ఒక్కటే ఉంటే ఎంచుకోవడానికి ఏమీ లేదు */}
          {view.facets.categories.length > 1 && (
            <CategoryFilter
              options={view.facets.categories}
              selected={filters.cats}
              onChange={(cats) => changeFilters({ cats })}
            />
          )}

          {total > 3 && (
            <WriterFilters
              filters={filters}
              facets={view.facets}
              onChange={changeFilters}
              onClear={() => setParams(new URLSearchParams(), { preventScrollReset: true })}
              active={active}
            />
          )}

          <div className="flex flex-col gap-4">
            {view.filtered.length === 0 ? (
              <p className="text-muted">No stories match these filters.</p>
            ) : (
              <>
                {(active || view.pageCount > 1) && (
                  <p className="text-sm text-muted" aria-live="polite">
                    Showing {view.start + 1}–{view.start + view.items.length} of {view.filtered.length}
                    {active && ` (filtered from ${total})`}
                  </p>
                )}
                <ul className="flex flex-col gap-4">
                  {view.items.map((post) => (
                    <li key={post.id}>
                      <PostCard post={post} writer={writer} tagHref={tagHref} />
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          <Pagination page={view.page} pageCount={view.pageCount} hrefFor={pageHref} />
        </>
      )}
    </section>
  );
}
