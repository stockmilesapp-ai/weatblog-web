import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useEditorState } from "@tiptap/react";
import { ExternalLink } from "lucide-react";
import Editor from "@/features/editor/Editor";
import { usePostEditor } from "@/features/editor/usePostEditor";
import { AlertMsg } from "@/shared/ui/fields/AlertMsg";
import { Button } from "@/shared/ui/fields/Button";
import { buttonClasses } from "@/shared/ui/fields/buttonClasses";
import { cardFields, imageState, TITLE_MAX } from "./postFields";
import { TagsInput } from "./TagsInput";
import { CategoryInput } from "./CategoryInput";
import { CommentsToggle } from "./CommentsToggle";
import { SaveStatus, type SaveState } from "./SaveStatus";
import { useLeaveGuard } from "./useLeaveGuard";
import { savePost, type EditablePost, type Post, type PostStatus } from "./posts";

type PostEditorFormProps = {
  postId: string;
  uid: string;
  initial: EditablePost;
  /** Writer handle: published post link కోసం (లేకపోతే null) */
  handle: string | null;
};

const AUTOSAVE_MS = 3000;
const MAX_HTML = 900_000; // body doc 1 MiB limit లోపు


export function PostEditorForm({ postId, uid, initial, handle }: PostEditorFormProps) {
  const kit = usePostEditor(postId, initial.html);
  const { editor } = kit;

  const [title, setTitle] = useState(initial.post?.title ?? "");
  const [tags, setTags] = useState<string[]>(initial.post?.tags ?? []);
  const [category, setCategory] = useState<string | null>(initial.post?.category ?? null);
  const [commentsClosed, setCommentsClosed] = useState(initial.post?.commentsClosed ?? false);
  const [post, setPost] = useState<Post | null>(initial.post);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [published, setPublished] = useState(false);
  const [dirty, setDirty] = useState(false);

  // ప్రతి మార్పుకి version++: save మధ్యలో writer type చేస్తే, save తర్వాత కూడా dirty గానే ఉండాలి
  const version = useRef(0);
  const saving = useRef(false);

  const markDirty = useCallback(() => {
    version.current++;
    setDirty(true);
    setSaveState((state) => (state === "error" ? "idle" : state));
  }, []);

  useEffect(() => {
    if (!editor) return;
    editor.on("update", markDirty);
    return () => {
      editor.off("update", markDirty);
    };
  }, [editor, markDirty]);

  const images = useEditorState({
    editor,
    selector: ({ editor }) => (editor ? imageState(editor.state.doc) : { pending: 0, failed: 0 }),
    equalityFn: (a, b) => a?.pending === b?.pending && a?.failed === b?.failed,
  }) ?? { pending: 0, failed: 0 };

  const save = useCallback(
    async (status: PostStatus, { auto = false } = {}) => {
      if (!editor || saving.current) return;
      const imgs = imageState(editor.state.doc);
      if (imgs.pending || imgs.failed) {
        if (!auto)
          setMessage(
            imgs.pending
              ? "Wait for the images to finish uploading."
              : "An image failed to upload. Retry or remove it first.",
          );
        return;
      }
      const cleanTitle = title.trim();
      if (status === "published" && !cleanTitle) {
        setMessage("Add a title before publishing.");
        return;
      }
      const html = editor.getHTML();
      if (html.length > MAX_HTML) {
        setMessage("This post is too long to save. Split it into two posts.");
        return;
      }

      saving.current = true;
      const startedAt = version.current;
      setSaveState("saving");
      if (!auto) setMessage(null);
      try {
        const saved = await savePost({
          postId,
          ownerUid: uid,
          title: cleanTitle,
          html,
          fields: cardFields(editor.state.doc),
          status,
          format: "rich",
          tags,
          category,
          commentsClosed,
          previous: post,
          cleanup: !auto,
        });
        setPost(saved);
        setSaveState("idle");
        if (version.current === startedAt) setDirty(false);
        if (!auto && status === "published") setPublished(true);
        if (!auto && status === "draft") setPublished(false);
      } catch (e) {
        console.error("savePost failed", e);
        setSaveState("error");
        setMessage(
          auto
            ? "Autosave failed. Check your connection; your text is still here."
            : "Couldn't save. Check your connection and try again.",
        );
      } finally {
        saving.current = false;
      }
    },
    [category, commentsClosed, editor, post, postId, tags, title, uid],
  );

  // B6 Autosave: drafts మాత్రమే. Published post మార్పులు "Update" నొక్కినప్పుడే readers కి
  const isDraft = (post?.status ?? "draft") === "draft";
  useEffect(() => {
    if (!dirty || !isDraft || saveState !== "idle") return;
    if (!post && !title.trim() && editor?.isEmpty) return; // ఖాళీ కొత్త post: save వద్దు
    const timer = setTimeout(() => void save("draft", { auto: true }), AUTOSAVE_MS);
    return () => clearTimeout(timer);
  }, [dirty, isDraft, saveState, post, title, editor, save, images.pending]);

  // ⌘S / Ctrl+S
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void save(post?.status ?? "draft");
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [save, post]);

  // Leave warning: save కాని మార్పులు / upload అవుతున్న images ఉంటే
  useLeaveGuard(dirty || images.pending > 0 || saveState === "saving");

  function changeTitle(next: string) {
    setTitle(next);
    markDirty();
  }

  const viewUrl = post?.status === "published" && post.slug && handle ? `/@${handle}/${post.slug}` : null;

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2 pb-2">
        <SaveStatus
          state={saveState}
          dirty={dirty}
          post={post}
          pending={images.pending}
          failed={images.failed}
        />
        <div className="ms-auto flex flex-wrap items-center gap-2">
          {viewUrl && (
            <Link to={viewUrl} target="_blank" className={buttonClasses({ variant: "ghost", size: "sm" })}>
              <ExternalLink className="size-3.5" aria-hidden="true" />
              View
            </Link>
          )}
          {post?.status === "published" ? (
            <>
              <Button variant="ghost" size="sm" onClick={() => void save("draft")} disabled={saveState === "saving"}>
                Unpublish
              </Button>
              <Button size="sm" onClick={() => void save("published")} loading={saveState === "saving"}>
                Update
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" size="sm" onClick={() => void save("draft")} disabled={saveState === "saving"}>
                Save draft
              </Button>
              <Button size="sm" onClick={() => void save("published")} loading={saveState === "saving"}>
                Publish
              </Button>
            </>
          )}
        </div>
      </div>

      {message && (
        <AlertMsg kind={saveState === "error" ? "error" : "warning"} onDismiss={() => setMessage(null)}>
          {message}
        </AlertMsg>
      )}
      {published && post?.status === "published" && (
        <AlertMsg kind="success" onDismiss={() => setPublished(false)}>
          Published!{" "}
          {viewUrl ? (
            <Link to={viewUrl} target="_blank" className="font-semibold underline">
              Open the post
            </Link>
          ) : (
            "Choose your @handle on the Dashboard to get a public link."
          )}
        </AlertMsg>
      )}

      <textarea
        value={title}
        onChange={(e) => changeTitle(e.target.value)}
        // Title ఒకే paragraph: Enter తో body లోకి వెళ్తుంది
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            editor?.commands.focus("start");
          }
        }}
        placeholder="Title"
        aria-label="Post title"
        rows={1}
        maxLength={TITLE_MAX}
        className="field-sizing-content w-full resize-none bg-transparent text-3xl leading-tight font-bold text-ink placeholder:text-muted/50 focus:outline-none md:text-4xl"
      />
      <div className="flex flex-wrap items-center gap-3">
        <CategoryInput
          category={category}
          onChange={(next) => {
            setCategory(next);
            markDirty();
          }}
        />
        <CommentsToggle
          closed={commentsClosed}
          onChange={(next) => {
            setCommentsClosed(next);
            markDirty();
          }}
        />
      </div>
      <TagsInput
        tags={tags}
        onChange={(next) => {
          setTags(next);
          markDirty();
        }}
      />
      <Editor
        kit={kit}
        onImportTitle={(imported) => {
          if (!title.trim()) changeTitle(imported);
        }}
      />
    </section>
  );
}
