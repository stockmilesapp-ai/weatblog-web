import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { Link } from "react-router";
import {
  Check,
  ClipboardCopy,
  Code2,
  Columns2,
  Eye,
  ExternalLink,
  FileUp,
  History,
  ImagePlus,
  Images,
  Monitor,
  Smartphone,
  Tablet,
  WandSparkles,
  type LucideIcon,
} from "lucide-react";
import { uploadImage } from "@/features/images/images";
import { checkImageFiles } from "@/features/editor/imageUploads";
import { AlertMsg } from "@/shared/ui/fields/AlertMsg";
import { Button } from "@/shared/ui/fields/Button";
import { buttonClasses } from "@/shared/ui/fields/buttonClasses";
import { SaveStatus, type SaveState } from "@/features/posts/SaveStatus";
import { useLeaveGuard } from "@/features/posts/useLeaveGuard";
import { TITLE_MAX } from "@/features/posts/postFields";
import { TagsInput } from "@/features/posts/TagsInput";
import { CategoryInput } from "@/features/posts/CategoryInput";
import { CommentsToggle } from "@/features/posts/CommentsToggle";
import {
  listRevisions,
  savePost,
  type EditablePost,
  type Post,
  type PostStatus,
  type Revision,
} from "@/features/posts/posts";
import { buildCustomPost, type BuiltPost } from "./buildPost";
import { customHtmlFields } from "./customHtml";
import { CodeEditor, type MonacoInstance } from "./CodeEditor";
import { setTailwindStyles } from "./monacoSetup";
import { PreviewFrame, type PreviewWidth } from "./PreviewFrame";
import { CODE_AI_PROMPT, STARTER_SOURCE } from "./codeTemplates";

type CodePostFormProps = {
  postId: string;
  uid: string;
  initial: EditablePost;
  handle: string | null;
};

type ViewMode = "code" | "split" | "preview";

const AUTOSAVE_MS = 3000;
const BUILD_MS = 300;
const MAX_BYTES = 950_000; // post body doc (html + css + source) 1 MiB లోపు
const bytes = (s: string) => new TextEncoder().encode(s).length;

// <img src="images/photo.jpg">: ఇంకా upload కాని local files
const LOCAL_IMG = /<img\b[^>]*?\ssrc\s*=\s*["'](?!https?:|data:|blob:)([^"']+)["']/gi;
const fileNameOf = (src: string) =>
  decodeURIComponent(src.split(/[?#]/)[0].split("/").pop() ?? "").toLowerCase();

export function CodePostForm({ postId, uid, initial, handle }: CodePostFormProps) {
  const [source, setSource] = useState(initial.source || STARTER_SOURCE);
  const [title, setTitle] = useState(initial.post?.title ?? "");
  const [tags, setTags] = useState<string[]>(initial.post?.tags ?? []);
  const [category, setCategory] = useState<string | null>(initial.post?.category ?? null);
  const [commentsClosed, setCommentsClosed] = useState(initial.post?.commentsClosed ?? false);
  const [post, setPost] = useState<Post | null>(initial.post);
  const [built, setBuilt] = useState<BuiltPost | null>(null);
  const [buildError, setBuildError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [view, setView] = useState<ViewMode>("split");
  const [width, setWidth] = useState<PreviewWidth>("full");
  const [split, setSplit] = useState(0.5);
  const [copied, setCopied] = useState(false);

  const editorRef = useRef<MonacoInstance | null>(null);
  const version = useRef(0);
  const saving = useRef(false);
  const imageInput = useRef<HTMLInputElement>(null);
  const localImageInput = useRef<HTMLInputElement>(null);
  const htmlInput = useRef<HTMLInputElement>(null);
  const splitBox = useRef<HTMLDivElement>(null);

  // ప్రతి మార్పుకి version++: save మధ్యలో type చేస్తే save తర్వాత కూడా dirty
  const markDirty = useCallback(() => {
    version.current++;
    setDirty(true);
    setSaveState((state) => (state === "error" ? "idle" : state));
  }, []);

  const changeSource = useCallback(
    (next: string) => {
      setSource(next);
      markDirty();
    },
    [markDirty],
  );

  // Type చేసినప్పుడల్లా (300ms ఆగి) sanitize + Tailwind compile → preview
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      buildCustomPost(source).then(
        (result) => {
          if (!active) return;
          setBuilt(result);
          setBuildError(null);
          setTailwindStyles(result.styles);
        },
        (e: unknown) => active && setBuildError(e instanceof Error ? e.message : "CSS error"),
      );
    }, BUILD_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [source]);

  const localImages = [...source.matchAll(LOCAL_IMG)].map((m) => m[1]);

  const save = useCallback(
    async (status: PostStatus, { auto = false } = {}) => {
      if (saving.current) return;
      if (uploading) {
        if (!auto) setMessage("Wait for the images to finish uploading.");
        return;
      }
      saving.current = true;
      const startedAt = version.current;
      setSaveState("saving");
      if (!auto) setMessage(null);
      try {
        const result = await buildCustomPost(source);
        const cleanTitle = (title.trim() || result.title || "").slice(0, TITLE_MAX);
        if (status === "published" && !cleanTitle) throw new UserError("Add a title before publishing.");
        if (status === "published" && localImages.length)
          throw new UserError("Some images point to files on your computer. Use “Link images” first.");
        if (bytes(result.html) + bytes(result.css) + bytes(source) > MAX_BYTES)
          throw new UserError("This post is too big to save. Remove some content or split it.");

        const saved = await savePost({
          postId,
          ownerUid: uid,
          title: cleanTitle,
          html: result.html,
          css: result.css,
          source,
          fields: customHtmlFields(result.html, result.description),
          status,
          format: "html",
          // Tags ఇవ్వకపోతే HTML లోని <meta name="keywords">
          tags: tags.length ? tags : result.keywords,
          // Category ఇవ్వకపోతే HTML లోని <meta name="category">
          category: category ?? result.category,
          commentsClosed,
          previous: post,
          cleanup: !auto,
        });
        setPost(saved);
        setSaveState("idle");
        if (version.current === startedAt) setDirty(false);
        if (!auto && status === "published") setMessage(null);
      } catch (e) {
        setSaveState(e instanceof UserError ? "idle" : "error");
        if (e instanceof UserError) setMessage(e.message);
        else {
          console.error("savePost failed", e);
          setMessage(auto ? "Autosave failed. Check your connection." : "Couldn't save. Check your connection and try again.");
        }
      } finally {
        saving.current = false;
      }
    },
    [category, commentsClosed, localImages.length, post, postId, source, tags, title, uid, uploading],
  );

  // Autosave: drafts మాత్రమే
  const isDraft = (post?.status ?? "draft") === "draft";
  useEffect(() => {
    if (!dirty || !isDraft || saveState !== "idle" || uploading) return;
    const timer = setTimeout(() => void save("draft", { auto: true }), AUTOSAVE_MS);
    return () => clearTimeout(timer);
  }, [dirty, isDraft, saveState, uploading, save]);

  // ⌘S: Monaco లోపల కూడా (Monaco keydown ని తానే తీసుకుంటుంది)
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  }, [save]);
  const statusRef = useRef<PostStatus>("draft");
  useEffect(() => {
    statusRef.current = post?.status ?? "draft";
  }, [post]);
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void saveRef.current(statusRef.current);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useLeaveGuard(dirty || uploading > 0 || saveState === "saving");

  function onEditorMount(editor: MonacoInstance) {
    editorRef.current = editor;
    // Monaco keybinding: ⌘S / Ctrl+S
    editor.addAction({
      id: "weatblog.save",
      label: "Save post",
      keybindings: [2048 | 49], // KeyMod.CtrlCmd | KeyCode.KeyS
      run: () => void saveRef.current(statusRef.current),
    });
  }

  /** Cursor దగ్గర text పెట్టడం (undo లో ఒక step) */
  function insertAtCursor(text: string) {
    const editor = editorRef.current;
    const selection = editor?.getSelection();
    if (!editor || !selection) {
      changeSource(`${source}\n${text}`);
      return;
    }
    editor.executeEdits("weatblog", [{ range: selection, text, forceMoveMarkers: true }]);
    editor.focus();
  }

  async function uploadFiles(files: File[]) {
    const { accepted, problems } = checkImageFiles(files);
    if (problems.length) setMessage(problems.join(" "));
    setUploading((n) => n + accepted.length);
    const results = await Promise.all(
      accepted.map(async (file) => {
        try {
          return { file, image: await uploadImage(file, postId) };
        } catch (e) {
          setMessage(`${file.name}: ${e instanceof Error ? e.message : "upload failed"}`);
          return { file, image: null };
        } finally {
          setUploading((n) => n - 1);
        }
      }),
    );
    return results;
  }

  // F11: Insert image → upload → cursor దగ్గర <img data-image-id>
  async function insertImages(files: File[]) {
    const results = await uploadFiles(files);
    const tags = results
      .filter((r) => r.image)
      .map(
        ({ image }) =>
          `<img data-image-id="${image!.id}" alt="" width="${image!.width}" height="${image!.height}" class="my-6 h-auto w-full rounded-xl">`,
      );
    if (tags.length) insertAtCursor(tags.join("\n"));
  }

  // F12: HTML file లోని src="photo.jpg" లకి అదే పేరు ఉన్న files upload చేసి data-image-id పెట్టడం
  async function linkLocalImages(files: File[]) {
    const wanted = new Set(localImages.map(fileNameOf));
    const matching = files.filter((f) => wanted.has(f.name.toLowerCase()));
    if (!matching.length) {
      setMessage(`None of the chosen files match: ${[...wanted].join(", ")}`);
      return;
    }
    const results = await uploadFiles(matching);
    let next = editorRef.current?.getValue() ?? source;
    for (const { file, image } of results) {
      if (!image) continue;
      next = next.replace(LOCAL_IMG, (tag, src: string) =>
        fileNameOf(src) === file.name.toLowerCase()
          ? tag.replace(/\ssrc\s*=\s*["'][^"']+["']/i, ` data-image-id="${image.id}"`)
          : tag,
      );
    }
    changeSource(next);
  }

  async function openHtmlFile(file: File | undefined) {
    if (!file) return;
    if (dirty && !window.confirm(`Replace the current code with "${file.name}"?`)) return;
    changeSource(await file.text());
  }

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(CODE_AI_PROMPT);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setMessage("Couldn't copy the prompt.");
    }
  }

  function startDrag(e: ReactPointerEvent) {
    e.preventDefault();
    const box = splitBox.current?.getBoundingClientRect();
    if (!box) return;
    const move = (ev: PointerEvent) =>
      setSplit(Math.min(0.8, Math.max(0.2, (ev.clientX - box.left) / box.width)));
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      document.body.style.userSelect = "";
    };
    document.body.style.userSelect = "none";
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  const viewUrl =
    post?.status === "published" && post.slug && handle ? `/@${handle}/${post.slug}` : null;
  const busy = saveState === "saving";
  const showCode = view !== "preview";
  const showPreview = view !== "code";
  const problems = [...(built?.warnings ?? []), ...(buildError ? [`CSS: ${buildError}`] : [])];

  return (
    <section className="flex flex-col gap-3">
      {/* Save bar */}
      <div className="flex flex-wrap items-center gap-2">
        <SaveStatus state={saveState} dirty={dirty} post={post} pending={uploading} failed={0} />
        <div className="ms-auto flex flex-wrap items-center gap-2">
          {viewUrl && (
            <Link to={viewUrl} target="_blank" className={buttonClasses({ variant: "ghost", size: "sm" })}>
              <ExternalLink className="size-3.5" aria-hidden="true" />
              View
            </Link>
          )}
          {post && <HistoryMenu postId={postId} onRestore={(rev) => changeSource(rev.source)} />}
          {post?.status === "published" ? (
            <>
              <Button variant="ghost" size="sm" onClick={() => void save("draft")} disabled={busy}>
                Unpublish
              </Button>
              <Button size="sm" onClick={() => void save("published")} loading={busy}>
                Update
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" size="sm" onClick={() => void save("draft")} disabled={busy}>
                Save draft
              </Button>
              <Button size="sm" onClick={() => void save("published")} loading={busy}>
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

      {/* Title + tools */}
      <div className="flex flex-wrap items-center gap-2 border-b border-line pb-2">
        <input
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            markDirty();
          }}
          maxLength={TITLE_MAX}
          placeholder={built?.title ?? "Title (from <title> if empty)"}
          aria-label="Post title"
          className="min-w-48 flex-1 bg-transparent text-lg font-bold text-ink placeholder:text-muted/60 focus:outline-none"
        />
        <Segmented
          label="View"
          value={view}
          onChange={setView}
          items={[
            ["code", Code2, "Code"],
            ["split", Columns2, "Split"],
            ["preview", Eye, "Preview"],
          ]}
        />
        {showPreview && (
          <Segmented
            label="Preview width"
            value={width}
            onChange={setWidth}
            items={[
              ["mobile", Smartphone, "Phone (375px)"],
              ["tablet", Tablet, "Tablet (768px)"],
              ["full", Monitor, "Full width"],
            ]}
          />
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <CategoryInput
          category={category ?? built?.category ?? null}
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
        tags={tags.length ? tags : (built?.keywords ?? [])}
        onChange={(next) => {
          setTags(next);
          markDirty();
        }}
      />

      <div className="flex flex-wrap items-center gap-1">
        <Button variant="ghost" size="sm" icon={ImagePlus} onClick={() => imageInput.current?.click()}>
          Insert image
        </Button>
        <Button variant="ghost" size="sm" icon={FileUp} onClick={() => htmlInput.current?.click()}>
          Open HTML file
        </Button>
        {localImages.length > 0 && (
          <Button variant="outline" size="sm" icon={Images} onClick={() => localImageInput.current?.click()}>
            Link images ({localImages.length})
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          icon={WandSparkles}
          onClick={() => editorRef.current?.getAction("editor.action.formatDocument")?.run()}
          title="Format document (⇧⌥F)"
        >
          Format
        </Button>
        <Button variant="ghost" size="sm" icon={copied ? Check : ClipboardCopy} onClick={copyPrompt}>
          {copied ? "Copied" : "Copy AI prompt"}
        </Button>
        <input ref={imageInput} type="file" accept="image/*" multiple hidden onChange={(e) => {
          void insertImages(Array.from(e.target.files ?? []));
          e.target.value = "";
        }} />
        <input ref={localImageInput} type="file" accept="image/*" multiple hidden onChange={(e) => {
          void linkLocalImages(Array.from(e.target.files ?? []));
          e.target.value = "";
        }} />
        <input ref={htmlInput} type="file" accept=".html,.htm,text/html" hidden onChange={(e) => {
          void openHtmlFile(e.target.files?.[0]);
          e.target.value = "";
        }} />
      </div>

      {(problems.length > 0 || (built?.notes.length ?? 0) > 0) && (
        <details className="rounded-lg border border-line bg-surface px-3 py-2 text-xs text-muted">
          <summary className="cursor-pointer font-semibold">
            {problems.length > 0 && `${problems.length} warning(s)`}
            {problems.length > 0 && (built?.notes.length ?? 0) > 0 && " · "}
            {(built?.notes.length ?? 0) > 0 && `${built!.notes.length} note(s) in comments`}
          </summary>
          <ul className="mt-2 list-disc ps-4">
            {problems.map((p, i) => (
              <li key={`p${i}`} className="text-warning">{p}</li>
            ))}
            {built?.notes.map((n, i) => <li key={`n${i}`}>{n}</li>)}
          </ul>
        </details>
      )}

      {/* Editor + preview */}
      <div
        ref={splitBox}
        className="flex h-[calc(100dvh-16rem)] min-h-[480px] flex-col overflow-hidden rounded-xl border border-line md:flex-row"
        style={{ "--split": `${split * 100}%` } as CSSProperties}
      >
        {showCode && (
          <div className={`min-h-0 flex-1 ${showPreview ? "md:w-[var(--split)] md:flex-none" : ""}`}>
            <CodeEditor value={source} onChange={changeSource} onMount={onEditorMount} />
          </div>
        )}
        {showCode && showPreview && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize editor and preview"
            onPointerDown={startDrag}
            className="hidden w-1.5 shrink-0 cursor-col-resize bg-line transition-colors hover:bg-brand md:block"
          />
        )}
        {showPreview && (
          <div className="min-h-0 min-w-0 flex-1">
            {built ? (
              <PreviewFrame html={built.html} css={built.css} script={built.script} width={width} />
            ) : (
              <p className="p-4 text-sm text-muted">{buildError ?? "Building preview…"}</p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

class UserError extends Error {}

function Segmented<T extends string>({
  label,
  value,
  onChange,
  items,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  items: [T, LucideIcon, string][];
}) {
  return (
    <div role="group" aria-label={label} className="flex rounded-lg border border-line p-0.5">
      {items.map(([key, Icon, text]) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          title={text}
          aria-label={text}
          onClick={() => onChange(key)}
          className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-muted hover:text-ink aria-pressed:bg-brand/10 aria-pressed:text-brand"
        >
          <Icon className="size-4" aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}

// F16: చివరి 5 saved versions, ఒకటి ఎంచుకుంటే editor లోకి (save చేసే వరకు post మారదు)
function HistoryMenu({ postId, onRestore }: { postId: string; onRestore: (rev: Revision) => void }) {
  const [open, setOpen] = useState(false);
  const [revisions, setRevisions] = useState<Revision[] | null>(null);

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next) {
      setRevisions(null);
      listRevisions(postId).then(setRevisions, () => setRevisions([]));
    }
  }

  return (
    <div className="relative">
      <Button variant="ghost" size="sm" icon={History} onClick={toggle} aria-expanded={open}>
        History
      </Button>
      {open && (
        <div className="absolute end-0 top-full z-20 mt-2 w-64 rounded-lg border border-line bg-surface py-1 text-sm shadow-lg">
          {revisions === null ? (
            <p className="px-3 py-2 text-muted">Loading…</p>
          ) : revisions.length === 0 ? (
            <p className="px-3 py-2 text-muted">No saved versions yet. Each Save / Publish keeps one (last 5).</p>
          ) : (
            revisions.map((rev) => (
              <button
                key={rev.id}
                type="button"
                onClick={() => {
                  if (window.confirm("Load this version into the editor? Your current code is replaced (save to keep it).")) {
                    onRestore(rev);
                    setOpen(false);
                  }
                }}
                className="flex w-full cursor-pointer flex-col px-3 py-2 text-start hover:bg-page"
              >
                <span className="font-medium text-ink">{rev.savedAt?.toLocaleString() ?? "Saving…"}</span>
                <span className="truncate text-xs text-muted">{rev.title || "Untitled"}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
