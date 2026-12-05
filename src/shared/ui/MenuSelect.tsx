import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check } from "lucide-react";

type MenuSelectProps<T extends string> = {
  icon: ReactNode;
  label: string; // screen readers కోసం button పేరు
  options: readonly T[];
  labels: Record<T, string>;
  value: T;
  onChange: (value: T) => void;
};

// Icon button + dropdown. ThemeSelect (తర్వాత ఇతర menus కూడా) ఇదే వాడతాయి
export default function MenuSelect<T extends string>({
  icon,
  label,
  options,
  labels,
  value,
  onChange,
}: MenuSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  // Menu బయట click చేసినా, Escape నొక్కినా మూసేయాలి
  useEffect(() => {
    if (!open) return;

    function onPointerDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function choose(option: T) {
    onChange(option);
    setOpen(false);
  }

  return (
    <div ref={rootRef} className="relative inline-flex">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex items-center justify-center rounded border-none cursor-pointer text-ink opacity-60 shadow-sm transition-all duration-200 hover:opacity-100 hover:shadow-md focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-brand"
      >
        {icon}
      </button>

      {open && (
        <div
          role="menu"
          aria-label={label}
          className="absolute end-0 top-full z-10 mt-2 w-40 overflow-hidden rounded border border-line bg-surface py-1 shadow-sm"
        >
          {options.map((option) => {
            const active = option === value;
            return (
              <button
                key={option}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => choose(option)}
                className={`flex w-full items-center justify-between px-3 py-2 text-sm font-medium transition-colors hover:bg-page ${
                  active ? "text-brand" : "text-ink"
                }`}
              >
                {labels[option]}
                {active && <Check className="size-4" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
