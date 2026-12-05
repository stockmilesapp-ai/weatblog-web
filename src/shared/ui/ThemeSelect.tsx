import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check, Palette } from "lucide-react";
import { applyTheme, loadTheme, themes, type Theme } from "../lib/theme";

const labels: Record<Theme, string> = {
  light: "Light",
  dark: "Dark",
  sunset: "Sunset",
  ocean: "Ocean",
  berry: "Berry",
};

export default function ThemeSelect() {
  const [theme, setTheme] = useState(loadTheme);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    applyTheme(theme);
  }, [theme]);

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

  function choose(value: Theme) {
    setTheme(value);
    setOpen(false);
  }

  return (
    <div ref={rootRef} className="relative inline-flex">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Change theme"
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex items-center justify-center rounded border-none cursor-pointer text-ink opacity-60 shadow-sm transition-all duration-200 hover:opacity-100 hover:shadow-md focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-brand"
      >
        <Palette className="size-5" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Theme"
          className="absolute end-0 top-full z-10 mt-2 w-40 overflow-hidden rounded border border-line bg-surface py-1 shadow-sm"
        >
          {themes.map((value) => {
            const active = value === theme;
            return (
              <button
                key={value}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => choose(value)}
                className={`flex w-full items-center justify-between px-3 py-2 text-sm font-medium transition-colors hover:bg-page ${
                  active ? "text-brand" : "text-ink"
                }`}
              >
                {labels[value]}
                {active && <Check className="size-4" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
