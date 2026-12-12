import { Link } from "react-router";
import { FirestoreImg } from "@/features/images/FirestoreImg";
import type { Post, Writer } from "@/features/posts/posts";
import { formatDate } from "@/shared/lib/formatDate";

type PostCardProps = {
  post: Post;
  writer: Writer;
  /** Home feed: పైన writer photo + పేరు. Writer page లో అక్కర్లేదు */
  showAuthor?: boolean;
  /** Tag chip నొక్కితే ఎక్కడికి (home: /?tag=, writer page: ?tag=) */
  tagHref?: (tag: string) => string;
};

// Home feed, writer page రెండిట్లోనూ ఒకే card
export function PostCard({ post, writer, showAuthor = false, tagHref }: PostCardProps) {
  const href = `/@${writer.handle}/${post.slug}`;

  return (
    <article className="group relative flex h-full flex-col gap-3 rounded-xl border border-line bg-surface p-4 transition-colors hover:border-brand sm:p-5">
      {showAuthor && (
        <Link
          to={`/@${writer.handle}`}
          className="relative z-10 flex w-fit items-center gap-2 text-sm text-muted hover:text-ink"
        >
          {writer.photoURL ? (
            <img
              src={writer.photoURL}
              alt=""
              referrerPolicy="no-referrer"
              className="size-6 rounded-full object-cover"
            />
          ) : (
            <span className="flex size-6 items-center justify-center rounded-full bg-brand/15 text-xs font-bold text-brand">
              {(writer.displayName ?? writer.handle).charAt(0).toUpperCase()}
            </span>
          )}
          <span className="font-medium">{writer.displayName ?? `@${writer.handle}`}</span>
        </Link>
      )}

      <div className="flex flex-1 gap-4">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg leading-snug font-bold group-hover:text-brand sm:text-xl">
            {/* Card మొత్తం click అయ్యేలా: link ::after తో card ని కప్పుతుంది */}
            <Link to={href} className="after:absolute after:inset-0 after:rounded-xl">
              {post.title}
            </Link>
          </h2>
          {post.excerpt && <p className="mt-2 line-clamp-2 text-sm text-muted">{post.excerpt}</p>}
        </div>
        {post.coverImageId && (
          <FirestoreImg
            id={post.coverImageId}
            small
            alt=""
            className="size-20 shrink-0 rounded-lg object-cover sm:size-24"
          />
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
        <span>{formatDate(post.publishedAt)}</span>
        <span aria-hidden="true">·</span>
        <span>{post.readingMinutes} min read</span>
        {post.format === "html" && (
          <span className="rounded-full bg-info/10 px-2 py-0.5 font-semibold text-info">Code</span>
        )}
        {tagHref &&
          post.tags.map((tag) => (
            <Link
              key={tag}
              to={tagHref(tag)}
              className="relative z-10 rounded-full bg-page px-2 py-0.5 hover:text-brand"
            >
              #{tag}
            </Link>
          ))}
      </div>
    </article>
  );
}

export function PostCardSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-3 rounded-xl border border-line bg-surface p-5" aria-hidden="true">
      <div className="h-4 w-32 rounded bg-line" />
      <div className="h-6 w-3/4 rounded bg-line" />
      <div className="h-4 w-full rounded bg-line" />
      <div className="h-3 w-40 rounded bg-line" />
    </div>
  );
}
