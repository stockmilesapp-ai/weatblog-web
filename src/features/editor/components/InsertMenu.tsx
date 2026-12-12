import { useEffect, useRef, useState } from "react";
import {
  FileInput,
  ImageUp,
  Megaphone,
  Plus,
  Table,
  SquarePlay,
  type LucideIcon,
} from "lucide-react";
import { ImportDialog } from "@/features/import/ImportDialog";
import type { PostEditorKit } from "../usePostEditor";
import { ImageUploadDialog } from "./ImageUploadDialog";

type InsertMenuProps = {
  kit: PostEditorKit;
  onImportTitle?: (title: string) => void;
};

type Dialog = "image" | "import" | null;

// Toolbar చివర "+ Insert": image, table, callout, YouTube, import
export function InsertMenu({ kit, onImportTitle }: InsertMenuProps) {
  const { editor } = kit;
  const [open, setOpen] = useState(false);
  const [dialog, setDialog] = useState<Dialog>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Menu బయట click చేసినా, Escape నొక్కినా మూసేయాలి
  useEffect(() => {
    if (!open) return;

    function onPointerDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function choose(action: () => void) {
    setOpen(false);
    action();
  }

  function insertTable() {
    editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
  }

  function insertCallout() {
    if (!editor) return;
    // Cursor ఉన్న paragraph ని box లో పెడుతుంది. Toggle: మళ్ళీ నొక్కితే తీసేస్తుంది
    if (editor.isActive("callout")) editor.chain().focus().lift("callout").run();
    else editor.chain().focus().wrapIn("callout", { type: "info" }).run();
  }

  function insertYoutube() {
    if (!editor) return;
    const url = window.prompt("YouTube link", "https://www.youtube.com/watch?v=");
    if (!url?.trim()) return;
    const ok = editor.chain().focus().setYoutubeVideo({ src: url.trim() }).run();
    kit.setNotice(ok ? null : "That doesn't look like a YouTube link.");
  }

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        title="Insert"
        className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-muted transition-colors hover:bg-surface hover:text-ink focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-hidden aria-expanded:bg-brand/10 aria-expanded:text-brand"
      >
        <Plus className="size-4.5" aria-hidden="true" />
        <span className="hidden sm:inline">Insert</span>
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Insert"
          className="absolute end-0 top-full z-20 mt-2 w-64 overflow-hidden rounded-lg border border-line bg-surface py-1 shadow-lg"
        >
          <Item
            icon={ImageUp}
            title="Upload image"
            hint="From your computer or phone"
            autoFocus
            onClick={() => choose(() => setDialog("image"))}
          />
          <Item icon={Table} title="Table" hint="3 × 3 with a header row" onClick={() => choose(insertTable)} />
          <Item
            icon={Megaphone}
            title="Callout box"
            hint="Highlight a tip or a warning"
            onClick={() => choose(insertCallout)}
          />
          <Item icon={SquarePlay} title="YouTube video" hint="Paste a video link" onClick={() => choose(insertYoutube)} />
          <div className="my-1 border-t border-line" />
          <Item
            icon={FileInput}
            title="Import HTML or Markdown"
            hint="A post written in another tool or by AI"
            onClick={() => choose(() => setDialog("import"))}
          />
        </div>
      )}

      <ImageUploadDialog
        open={dialog === "image"}
        onClose={() => {
          setDialog(null);
          buttonRef.current?.focus();
        }}
        onInsert={(files) => kit.addImages(files)}
      />
      <ImportDialog
        open={dialog === "import"}
        kit={kit}
        onTitle={onImportTitle}
        onClose={() => {
          setDialog(null);
          buttonRef.current?.focus();
        }}
      />
    </div>
  );
}

function Item({
  icon: Icon,
  title,
  hint,
  autoFocus,
  onClick,
}: {
  icon: LucideIcon;
  title: string;
  hint: string;
  autoFocus?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      autoFocus={autoFocus}
      onClick={onClick}
      className="flex w-full cursor-pointer items-start gap-3 px-3 py-2.5 text-start transition-colors hover:bg-page focus-visible:bg-page focus-visible:outline-hidden"
    >
      <Icon className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden="true" />
      <span className="flex flex-col">
        <span className="text-sm font-medium text-ink">{title}</span>
        <span className="text-xs text-muted">{hint}</span>
      </span>
    </button>
  );
}
