import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { toHandle } from "@/features/writers/handle";
import { getPublishedPost, getWriter, type Post, type Writer } from "@/features/posts/posts";
import { PostHtml } from "@/features/posts/PostHtml";
import { CustomHtmlView } from "@/features/posts/CustomHtmlView";
import { scriptFromSource } from "@/features/code-editor/customHtml";
import NotFoundPage from "@/pages/NotFoundPage";
import { formatDate } from "@/shared/lib/formatDate";
import { Spinner } from "@/shared/ui/Spinner";
import { useAuthStore } from "@/app/store/useAuthStore";
import { isPlatformAdmin, isWriterRole } from "@/features/auth/auth";
import { CommentsSection, type CommentViewer } from "@/features/comments/CommentsSection";

type Loaded = {
  key: string;
  writer: Writer | null;
  post: Post | null;
  html: string;
  css: string;
  /** Code post సొంత JavaScript (source లోని <script>) */
  script: string;
  error?: boolean;
};

// /@handle/:slug — ఒక published post
export default function WriterPostPage() {
  const params = useParams();
  const handle = toHandle(params.handle);
  const slug = params.slug ?? "";
  const key = `${handle}/${slug}`;
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    if (!handle || !slug) return;
    let active = true;
    (async () => {
      try {
        const writer = await getWriter(handle);
        const found = writer ? await getPublishedPost(writer.uid, slug) : null;
        if (active)
          setLoaded({
            key,
            writer,
            post: found?.post ?? null,
            html: found?.html ?? "",
            css: found?.css ?? "",
            script: found?.post.format === "html" ? scriptFromSource(found.source) : "",
          });
      } catch (e) {
        console.error("post page failed", e);
        if (active) setLoaded({ key, writer: null, post: null, html: "", css: "", script: "", error: true });
      }
    })();
    return () => {
      active = false;
    };
  }, [handle, slug, key]);

  const current = loaded?.key === key ? loaded : null;
  useEffect(() => {
    if (current?.post) document.title = `${current.post.title} · WeAtBlog`;
  }, [current]);

  if (!current) return <Spinner />;
  if (current.error) return <p className="text-muted">Couldn't load this post. Please try again.</p>;
  if (!current.post || !current.writer) return <NotFoundPage />;

  const { post, writer, html, css, script } = current;
  const comments = <PostComments postId={post.id} ownerUid={post.ownerUid} closed={post.commentsClosed} />;

  // Code post: writer design పూర్తి వెడల్పులో, మన title header లేకుండా (post కి సొంత hero ఉంటుంది)
  if (post.format === "html") {
    return (
      <article className="flex flex-col gap-4">
        <Link to={`/@${handle}`} className="text-sm text-brand hover:underline">
          ← All stories
        </Link>
        {/* w-screen (100vw) లో scrollbar వెడల్పు కూడా ఉంటుంది → పక్కకి scroll. 100cqw = layout వెడల్పు.
            overflow-x-clip: post లోని ఏదైనా వెడల్పైన element page ని పక్కకి జరపకూడదు */}
        <div className="relative left-1/2 w-[100cqw] -translate-x-1/2 overflow-x-clip">
          <CustomHtmlView html={html} css={css} script={script} />
        </div>
        {comments}
      </article>
    );
  }

  return (
    <article className="flex flex-col gap-6">
      <Link to={`/@${handle}`} className="text-sm text-brand hover:underline">
        ← All stories
      </Link>
      <header className="flex flex-col gap-4">
        <h1 className="text-3xl leading-tight font-bold md:text-4xl">{post.title}</h1>
        <div className="flex items-center gap-3 text-sm text-muted">
          {writer.photoURL && (
            <img
              src={writer.photoURL}
              alt=""
              referrerPolicy="no-referrer"
              className="size-9 rounded-full object-cover"
            />
          )}
          <div>
            <p className="font-medium text-ink">{writer.displayName ?? `@${writer.handle}`}</p>
            <p>
              {formatDate(post.publishedAt)} · {post.readingMinutes} min read
            </p>
          </div>
        </div>
      </header>
      <PostHtml html={html} />
      {comments}
    </article>
  );
}

/** Login అయిన user → comment author (పేరు, photo Google నుంచి; handle writers కి మాత్రమే) */
function PostComments({ postId, ownerUid, closed }: { postId: string; ownerUid: string; closed: boolean }) {
  const status = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);
  const signingIn = useAuthStore((state) => state.signingIn);
  const signIn = useAuthStore((state) => state.signIn);

  const viewer: CommentViewer | null = user
    ? {
        uid: user.uid,
        name: user.name,
        photo: user.photoURL,
        handle: isWriterRole(user) && user.status === "active" ? user.handle : null,
        isAdmin: isPlatformAdmin(user),
        blocked: user.status === "blocked",
      }
    : null;

  return (
    <CommentsSection
      postId={postId}
      postOwnerUid={ownerUid}
      closed={closed}
      viewer={viewer}
      authLoading={status === "loading"}
      signingIn={signingIn}
      onSignIn={() => signIn("reader")}
    />
  );
}
