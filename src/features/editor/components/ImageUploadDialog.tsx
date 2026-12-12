import { useEffect, useId, useRef, useState, type DragEvent } from "react";
import { ImagePlus, X } from "lucide-react";
import { Button } from "@/shared/ui/fields/Button";
import { AlertMsg } from "@/shared/ui/fields/AlertMsg";
// ఒకేసారి ఎన్ని, ఎంత పెద్దవి: paste / drop కి కూడా ఇవే నియమాలు
import { checkImageFiles, MAX_FILE_MB, MAX_FILES } from "../imageUploads";

type Picked = { id: string; file: File; url: string };

type ImageUploadDialogProps = {
  open: boolean;
  onClose: () => void;
  onInsert: (files: File[]) => void;
};

function formatSize(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.round(bytes / 1024)} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

// Native <dialog>: focus trap, Escape, backdrop browser నే ఇస్తుంది.
// Top layer లో తెరుచుకుంటుంది కాబట్టి sticky toolbar లోపల ఉన్నా కత్తిరించబడదు
export function ImageUploadDialog({
  open,
  onClose,
  onInsert,
}: ImageUploadDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const [picked, setPicked] = useState<Picked[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  // Child elements మీద dragenter/leave మళ్ళీ మళ్ళీ వస్తాయి: లెక్కపెట్టాలి
  const dragDepth = useRef(0);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Preview URLs: dialog మూసినా, component పోయినా memory విడుదల చేయాలి
  const pickedRef = useRef(picked);
  useEffect(() => {
    pickedRef.current = picked;
  }, [picked]);
  useEffect(
    () => () => pickedRef.current.forEach((p) => URL.revokeObjectURL(p.url)),
    [],
  );

  function reset() {
    picked.forEach((p) => URL.revokeObjectURL(p.url));
    setPicked([]);
    setError(null);
    setDragging(false);
    dragDepth.current = 0;
  }

  function close() {
    reset();
    onClose();
  }

  function addFiles(list: FileList | null) {
    if (!list?.length) return;
    const { accepted, problems } = checkImageFiles(
      Array.from(list),
      picked.length,
    );
    setError(problems.length ? problems.join(" ") : null);

    setPicked((current) => [
      ...current,
      ...accepted.map((file) => ({
        id: crypto.randomUUID(),
        file,
        url: URL.createObjectURL(file),
      })),
    ]);
  }

  function remove(id: string) {
    setPicked((current) => {
      const item = current.find((p) => p.id === id);
      if (item) URL.revokeObjectURL(item.url);
      return current.filter((p) => p.id !== id);
    });
  }

  function insert() {
    if (!picked.length) return;
    onInsert(picked.map((p) => p.file));
    close();
  }

  function onDragEnter(e: DragEvent) {
    e.preventDefault();
    dragDepth.current += 1;
    setDragging(true);
  }
  function onDragLeave(e: DragEvent) {
    e.preventDefault();
    dragDepth.current -= 1;
    if (dragDepth.current <= 0) setDragging(false);
  }
  function onDrop(e: DragEvent) {
    e.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    addFiles(e.dataTransfer.files);
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      // Escape: browser close చేస్తుంది, మన state కూడా reset కావాలి
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      // Backdrop (dialog బయట) click చేస్తే మూసేయాలి
      onClick={(e) => e.target === dialogRef.current && close()}
      className="m-auto w-[min(36rem,calc(100%-2rem))] rounded-2xl border border-line bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/50"
    >
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-center justify-between">
          <h2 id={titleId} className="text-lg font-semibold">
            Add images
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-page hover:text-ink focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-hidden"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        {/* Drop zone: drag & drop లేదా click చేసి ఎంచుకోవచ్చు */}
        <div
          onDragEnter={onDragEnter}
          onDragOver={(e) => e.preventDefault()}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          className={`flex flex-col items-center gap-3 rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors ${
            dragging ? "border-brand bg-brand/5" : "border-line bg-page"
          }`}
        >
          <ImagePlus
            className={`size-10 ${dragging ? "text-brand" : "text-muted"}`}
            aria-hidden="true"
          />
          <div>
            <p className="font-medium">
              {dragging ? "Drop to add" : "Drag & drop images here"}
            </p>
            <p className="mt-1 text-xs text-muted">
              JPG, PNG, WebP, HEIC · up to {MAX_FILES} images ·{" "}
              {MAX_FILE_MB} MB each
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => inputRef.current?.click()}
          >
            Choose from device
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => {
              addFiles(e.target.files);
              // అదే file మళ్ళీ ఎంచుకున్నా onChange రావాలి
              e.target.value = "";
            }}
          />
        </div>

        {error && (
          <AlertMsg kind="warning" onDismiss={() => setError(null)}>
            {error}
          </AlertMsg>
        )}

        {picked.length > 0 && (
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {picked.map((p) => (
              <li
                key={p.id}
                className="group relative overflow-hidden rounded-lg border border-line bg-page"
              >
                <img
                  src={p.url}
                  alt={p.file.name}
                  className="aspect-square w-full object-cover"
                />
                <p className="truncate px-2 py-1 text-[11px] text-muted">
                  {formatSize(p.file.size)}
                </p>
                <button
                  type="button"
                  onClick={() => remove(p.id)}
                  aria-label={`Remove ${p.file.name}`}
                  className="absolute end-1 top-1 inline-flex size-7 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white transition-opacity hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-white"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
          <Button variant="ghost" size="sm" onClick={close}>
            Cancel
          </Button>
          <Button size="sm" disabled={!picked.length} onClick={insert}>
            {picked.length > 1
              ? `Insert ${picked.length} images`
              : "Insert image"}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
