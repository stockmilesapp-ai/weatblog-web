import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, FolderOpen } from "lucide-react";
import { categoryLabel } from "@/features/posts/postFields";

type CategoryFilterProps = {
  /** అందుబాటులో ఉన్న categories (count ఉంటే పక్కన చూపిస్తాం) */
  options: [string, number | null][];
  selected: string[];
  onChange: (next: string[]) => void;
};

// Multi-select dropdown: ఒకటి కంటే ఎక్కువ categories ఎంచుకోవచ్చు. ఏదీ ఎంచుకోకపోతే అన్నీ.
export function CategoryFilter({ options, selected, onChange }: CategoryFilterProps) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const panelId = useId();

  // బయట click / Escape తో మూయడం
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!options.length) return null;

  const label =
    selected.length === 0
      ? "All categories"
      : selected.length <= 2
        ? selected.map(categoryLabel).join(", ")
        : `${selected.length} categories`;

  const toggle = (name: string) =>
    onChange(selected.includes(name) ? selected.filter((c) => c !== name) : [...selected, name]);

  return (
    <div ref={box} className="relative w-fit">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={panelId}
        className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:border-brand ${
          selected.length ? "border-brand text-ink" : "border-line text-muted"
        }`}
      >
        <FolderOpen className="size-4" aria-hidden="true" />
        {label}
        <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>

      {open && (
        <div
          id={panelId}
          role="group"
          aria-label="Categories"
          className="absolute start-0 top-full z-30 mt-1 flex max-h-80 min-w-56 flex-col overflow-y-auto rounded-lg border border-line bg-surface p-1 shadow-lg"
        >
          {options.map(([name, count]) => {
            const on = selected.includes(name);
            return (
              <button
                key={name}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(name)}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-start text-sm text-ink hover:bg-page"
              >
                <span
                  className={`flex size-4 shrink-0 items-center justify-center rounded border ${
                    on ? "border-brand bg-brand text-on-brand" : "border-line"
                  }`}
                  aria-hidden="true"
                >
                  {on && <Check className="size-3" />}
                </span>
                <span className="flex-1">{categoryLabel(name)}</span>
                {count !== null && <span className="text-xs text-muted">{count}</span>}
              </button>
            );
          })}
          {selected.length > 0 && (
            <button
              type="button"
              onClick={() => {
                onChange([]);
                setOpen(false);
              }}
              className="mt-1 cursor-pointer rounded-md border-t border-line px-2 py-2 text-start text-sm text-brand hover:bg-page"
            >
              Show all categories
            </button>
          )}
        </div>
      )}
    </div>
  );
}

