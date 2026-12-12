import { useEffect, useId, useRef, useState } from "react";
import { Check, ClipboardCopy, FileUp, ImagePlus, X } from "lucide-react";
import { Button } from "@/shared/ui/fields/Button";
import { AlertMsg } from "@/shared/ui/fields/AlertMsg";
import type { PostEditorKit } from "@/features/editor/usePostEditor";
import { forgetUpload, startUploads } from "@/features/editor/imageUploads";
import {
  AI_PROMPT,
  prepareImport,
  type ImportFormat,
  type ImportReport,
} from "./convertImport";

type ImportDialogProps = {
  open: boolean;
  kit: PostEditorKit;
  onTitle?: (title: string) => void;
  onClose: () => void;
};

const MAX_TEXT = 800_000; // body doc 1 MiB లోపు ఉండాలి

// Import: paste / file → preview కాదు, నేరుగా editor లోకి → report
export function ImportDialog({ open, kit, onTitle, onClose }: ImportDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const imagesRef = useRef<HTMLInputElement>(null);
  const titleId = useId();

  const [text, setText] = useState("");
  const [fileName, setFileName] = useState<string>();
  const [format, setFormat] = useState<ImportFormat>("auto");
  const [localFiles, setLocalFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<ImportReport | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  function close() {
    if (busy) return;
    setText("");
    setFileName(undefined);
    setFormat("auto");
    setLocalFiles([]);
    setError(null);
    setReport(null);
    onClose();
  }

  async function readFile(file: File | undefined) {
    if (!file) return;
    if (file.size > MAX_TEXT) {
      setError("That file is too big to import.");
      return;
    }
    setText(await file.text());
    setFileName(file.name);
    setError(null);
  }

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(AI_PROMPT);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Couldn't copy. Select the text in your browser and copy it manually.");
    }
  }

  async function runImport() {
    const editor = kit.editor;
    if (!editor || !text.trim()) return;
    if (text.length > MAX_TEXT) {
      setError("This post is too long to import.");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const prepared = await prepareImport({
        text,
        format,
        fileName,
        localFiles,
        postId: kit.postId,
      });

      // ఖాళీ editor: మొత్తం మార్చు. లేకపోతే cursor దగ్గర కలుపు
      const ok = editor.isEmpty
        ? editor.chain().focus().setContent(prepared.html).run()
        : editor.chain().focus().insertContent(prepared.html).run();
      if (!ok) {
        prepared.uploadKeys.forEach(forgetUpload);
        throw new Error("The editor couldn't read this content.");
      }

      startUploads(editor, prepared.uploadKeys);
      if (prepared.title) onTitle?.(prepared.title);
      setReport(prepared.report);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Import failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => e.target === dialogRef.current && close()}
      className="m-auto w-[min(40rem,calc(100%-2rem))] rounded-2xl border border-line bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/50"
    >
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id={titleId} className="text-lg font-semibold">
              {report ? "Import finished" : "Import HTML or Markdown"}
            </h2>
            {!report && (
              <p className="mt-1 text-sm text-muted">
                Paste a post or choose a file. Scripts, styles and unsupported parts are removed.
              </p>
            )}
          </div>
          <Button variant="ghost" size="sm" icon={X} aria-label="Close" onClick={close} />
        </div>

        {report ? (
          <ReportView report={report} />
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" icon={FileUp} onClick={() => fileRef.current?.click()}>
                Choose file
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept=".html,.htm,.md,.markdown,.txt,text/html,text/markdown,text/plain"
                hidden
                onChange={(e) => {
                  void readFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              {fileName && <span className="truncate text-xs text-muted">{fileName}</span>}
              <label className="ms-auto flex items-center gap-2 text-xs text-muted">
                Format
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as ImportFormat)}
                  className="rounded-md border border-line bg-page px-2 py-1 text-ink"
                >
                  <option value="auto">Detect</option>
                  <option value="html">HTML</option>
                  <option value="markdown">Markdown</option>
                </select>
              </label>
            </div>

            <textarea
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setFileName(undefined);
              }}
              rows={10}
              spellCheck={false}
              aria-label="Post HTML or Markdown"
              placeholder={"<h1>My post</h1>\n<p>Hello…</p>\n\nor\n\n# My post\n\nHello…"}
              className="w-full resize-y rounded-lg border border-line bg-page p-3 font-mono text-xs text-ink focus:border-brand focus:outline-none"
            />

            <div className="flex flex-col gap-1 text-xs text-muted">
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="ghost" size="sm" icon={ImagePlus} onClick={() => imagesRef.current?.click()}>
                  Images used in this post
                </Button>
                <input
                  ref={imagesRef}
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  onChange={(e) => {
                    setLocalFiles(Array.from(e.target.files ?? []));
                    e.target.value = "";
                  }}
                />
                {localFiles.length > 0 && (
                  <span>
                    {localFiles.length} chosen: {localFiles.map((f) => f.name).join(", ")}
                  </span>
                )}
              </div>
              <p>
                Only needed when the HTML points to files on your computer (like{" "}
                <code>images/photo.jpg</code>). Images inside the HTML or on the web are fetched
                automatically.
              </p>
            </div>

            {error && <AlertMsg kind="error">{error}</AlertMsg>}
          </>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4">
          {report ? (
            <Button onClick={close}>Done</Button>
          ) : (
            <>
              <Button
                variant="ghost"
                size="sm"
                icon={copied ? Check : ClipboardCopy}
                onClick={copyPrompt}
                className="me-auto"
                title="Instructions to give ChatGPT, Gemini or Claude so the post imports cleanly"
              >
                {copied ? "Copied" : "Copy AI prompt"}
              </Button>
              <Button variant="ghost" onClick={close} disabled={busy}>
                Cancel
              </Button>
              <Button onClick={runImport} loading={busy} disabled={!text.trim()}>
                Import
              </Button>
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}

function ReportView({ report }: { report: ImportReport }) {
  const { counts, failedImages, removed, notes } = report;
  const parts = [
    [counts.headings, "heading"],
    [counts.paragraphs, "paragraph"],
    [counts.images, "image"],
    [counts.tables, "table"],
    [counts.callouts, "callout"],
    [counts.videos, "video"],
  ] as const;
  const summary = parts
    .filter(([n]) => n > 0)
    .map(([n, word]) => `${n} ${word}${n === 1 ? "" : "s"}`)
    .join(", ");
  const removedList = Object.entries(removed);

  return (
    <div className="flex flex-col gap-3 text-sm">
      <AlertMsg kind="success">
        Imported {summary || "the content"}.
        {counts.images > 0 && " Images are uploading in the background."}
      </AlertMsg>

      {failedImages.length > 0 && (
        <AlertMsg kind="warning" title={`${failedImages.length} image(s) need your help`}>
          <ul className="list-disc ps-4">
            {failedImages.map((f, i) => (
              <li key={i}>
                <strong>{f.label}</strong>: {f.reason}
              </li>
            ))}
          </ul>
          <p className="mt-1">A yellow box marks each place in the post.</p>
        </AlertMsg>
      )}

      {removedList.length > 0 && (
        <AlertMsg kind="info" title="Removed for safety">
          {removedList.map(([tag, n]) => `<${tag}> × ${n}`).join(", ")}
        </AlertMsg>
      )}

      {notes.length > 0 && (
        <AlertMsg kind="info" title="Notes left in the file (not added to the post)">
          <ul className="list-disc ps-4">
            {notes.map((note, i) => (
              <li key={i}>{note}</li>
            ))}
          </ul>
        </AlertMsg>
      )}
    </div>
  );
}
