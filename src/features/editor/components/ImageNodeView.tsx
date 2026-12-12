import { useEffect, useId, useState } from "react";
import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import { CircleAlert, Loader2, RotateCcw, Trash2 } from "lucide-react";
import { loadImageUrl } from "@/features/images/images";
import {
  finalAttrs,
  forgetUpload,
  isPending,
  previewUrlFor,
  resultFor,
  retryUpload,
} from "../imageUploads";

type Loaded = { id: string; url: string | null; failed: boolean };

// Editor లో ఒక image: preview / uploading / error / ready, + caption, alt
export function ImageNodeView({
  node,
  editor,
  selected,
  updateAttributes,
  deleteNode,
}: ReactNodeViewProps) {
  const { imageId, uploadKey, status, error, alt, caption, width, height } =
    node.attrs as {
      imageId: string | null;
      uploadKey: string | null;
      status: "uploading" | "error" | null;
      error: string | null;
      alt: string;
      caption: string;
      width: number | null;
      height: number | null;
    };

  const altId = useId();
  const [altOpen, setAltOpen] = useState(false);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const editable = editor.isEditable;

  // Upload అయిన image: Firestore (లేదా cache) నుంచి blob URL
  useEffect(() => {
    if (!imageId) return;
    let active = true;
    loadImageUrl(imageId).then(
      (url) => active && setLoaded({ id: imageId, url, failed: false }),
      () => active && setLoaded({ id: imageId, url: null, failed: true }),
    );
    return () => {
      active = false;
    };
  }, [imageId]);

  // Undo/redo తో పాత "uploading" node తిరిగి వస్తే: upload ఇప్పటికే అయిపోయి ఉంటే సరిచేయాలి
  useEffect(() => {
    const done = uploadKey ? resultFor(uploadKey) : undefined;
    if (done) updateAttributes(finalAttrs(done));
  }, [uploadKey, updateAttributes]);

  const current = loaded && loaded.id === imageId ? loaded : null;
  const preview = uploadKey ? previewUrlFor(uploadKey) : undefined;
  const src = imageId ? current?.url : preview;

  const uploading = status === "uploading" && !!uploadKey && isPending(uploadKey);
  // Upload మధ్యలో page మారితే / undo తర్వాత file లేకపోతే: retry కుదరదు
  const lost = !imageId && !!uploadKey && !isPending(uploadKey) && !resultFor(uploadKey);
  const failed = status === "error" || lost || !!current?.failed;
  const failMessage = current?.failed
    ? "This image could not be loaded."
    : lost
      ? "This upload was interrupted. Remove it and add the image again."
      : (error ?? "Upload failed.");

  function remove() {
    if (uploadKey) forgetUpload(uploadKey);
    deleteNode();
  }

  return (
    <NodeViewWrapper as="figure" data-type="image" className="not-prose my-8">
      <div
        data-drag-handle
        className={`relative overflow-hidden rounded-lg bg-surface ${
          selected ? "ring-2 ring-brand ring-offset-2 ring-offset-page" : ""
        }`}
      >
        {src ? (
          <img
            src={src}
            alt={alt}
            width={width ?? undefined}
            height={height ?? undefined}
            draggable={false}
            className={`mx-auto block h-auto max-h-[80vh] w-auto max-w-full transition-opacity ${
              uploading ? "opacity-60" : ""
            }`}
          />
        ) : (
          <div className="flex aspect-video items-center justify-center text-muted">
            {!failed && (
              <Loader2 className="size-6 animate-spin" aria-hidden="true" />
            )}
          </div>
        )}

        {uploading && (
          <span
            role="status"
            className="absolute start-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-black/65 px-3 py-1 text-xs font-medium text-white"
          >
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            Uploading…
          </span>
        )}

        {failed && (
          <div
            role="alert"
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-page/85 p-4 text-center"
          >
            <CircleAlert className="size-6 text-danger" aria-hidden="true" />
            <p className="max-w-sm text-sm text-ink">{failMessage}</p>
            {editable && (
              <div className="flex gap-2">
                {status === "error" && uploadKey && isPending(uploadKey) && (
                  <button
                    type="button"
                    onClick={() => retryUpload(editor, uploadKey)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-brand px-3 py-1.5 text-xs font-semibold text-brand hover:bg-brand/10"
                  >
                    <RotateCcw className="size-3.5" aria-hidden="true" />
                    Retry
                  </button>
                )}
                <button
                  type="button"
                  onClick={remove}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-muted hover:bg-surface hover:text-ink"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                  Remove
                </button>
              </div>
            )}
          </div>
        )}

        {/* Alt text: screen readers కోసం. సెట్ అయితే ✓ */}
        {editable && !failed && (
          <button
            type="button"
            onClick={() => setAltOpen((open) => !open)}
            aria-expanded={altOpen}
            aria-controls={altId}
            title={alt ? `Alt text: ${alt}` : "Add alt text"}
            className={`absolute start-3 top-3 cursor-pointer rounded-md px-2 py-1 text-[11px] font-bold tracking-wide ${
              alt ? "bg-black/65 text-white" : "bg-warning text-page"
            }`}
          >
            ALT{alt ? " ✓" : ""}
          </button>
        )}
      </div>

      {editable && altOpen && (
        <label id={altId} className="mt-2 flex flex-col gap-1 text-xs text-muted">
          Alt text (describe the image for people who can't see it)
          <input
            value={alt}
            onChange={(e) => updateAttributes({ alt: e.target.value })}
            onKeyDown={(e) => e.key === "Enter" && setAltOpen(false)}
            maxLength={250}
            autoFocus
            placeholder="e.g. Gold price chart for 2026"
            className="rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
          />
        </label>
      )}

      {editable ? (
        <input
          value={caption}
          onChange={(e) => updateAttributes({ caption: e.target.value })}
          maxLength={300}
          placeholder="Add a caption (optional)"
          aria-label="Image caption"
          className="mt-2 w-full bg-transparent text-center text-sm text-muted placeholder:text-muted/50 focus:outline-none"
        />
      ) : (
        caption && (
          <figcaption className="mt-2 text-center text-sm text-muted">
            {caption}
          </figcaption>
        )
      )}
    </NodeViewWrapper>
  );
}
