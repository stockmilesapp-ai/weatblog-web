import { lazy, Suspense, useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { Loader2 } from "lucide-react";
import { useAuthStore } from "@/app/store/useAuthStore";
import { getAccount } from "@/features/account/account";
import { PostEditorForm } from "@/features/posts/PostEditorForm";
import { isPostId, loadPostForEdit, type EditablePost } from "@/features/posts/posts";
import { AlertMsg } from "@/shared/ui/fields/AlertMsg";
import { Spinner } from "@/shared/ui/Spinner";

// Code mode (Monaco, Tailwind compiler) పెద్దది: Code post తెరిచినప్పుడే download
const CodePostForm = lazy(() =>
  import("@/features/code-editor/CodePostForm").then((m) => ({ default: m.CodePostForm })),
);

type Loaded = {
  postId: string;
  data?: EditablePost;
  handle?: string | null;
  error?: string;
};

// /studio/posts/:postId/edit — కొత్త post కూడా ఇదే (/studio/posts/new ఇక్కడికి redirect).
// Firestore లో post లేకపోతే ఖాళీ editor; refresh చేసినా అదే id, అదే draft.
export default function EditPostPage() {
  const { postId } = useParams();
  // కొత్త post కి మాత్రమే: /studio/posts/new?format=html → ?format=html
  const [params] = useSearchParams();
  const uid = useAuthStore((state) => state.user?.uid);
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    if (!uid || !isPostId(postId)) return;
    let active = true;
    Promise.all([loadPostForEdit(postId, uid), getAccount(uid)])
      .then(([data, account]) => {
        if (active) setLoaded({ postId, data, handle: account?.handle ?? null });
      })
      .catch((e: unknown) => {
        if (active)
          setLoaded({
            postId,
            error: e instanceof Error ? e.message : "Couldn't open this post.",
          });
      });
    return () => {
      active = false;
    };
  }, [postId, uid]);

  if (!isPostId(postId)) {
    return <Problem text="This post link is not valid." />;
  }

  const current = loaded?.postId === postId ? loaded : null;
  if (current?.error) return <Problem text={current.error} />;
  if (!current?.data || !uid) {
    return (
      <div className="flex justify-center py-16" role="status">
        <Loader2 className="size-6 animate-spin text-muted" aria-hidden="true" />
        <span className="sr-only">Loading post…</span>
      </div>
    );
  }

  const format = current.data.post?.format ?? (params.get("format") === "html" ? "html" : "rich");
  if (format === "html") {
    return (
      <Suspense fallback={<Spinner label="Loading code editor…" />}>
        <CodePostForm
          key={postId}
          postId={postId}
          uid={uid}
          initial={current.data}
          handle={current.handle ?? null}
        />
      </Suspense>
    );
  }

  return (
    <PostEditorForm
      key={postId}
      postId={postId}
      uid={uid}
      initial={current.data}
      handle={current.handle ?? null}
    />
  );
}

function Problem({ text }: { text: string }) {
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      <AlertMsg kind="error">{text}</AlertMsg>
      <Link to="/studio/posts" className="text-sm text-brand underline">
        ← Back to posts
      </Link>
    </div>
  );
}
