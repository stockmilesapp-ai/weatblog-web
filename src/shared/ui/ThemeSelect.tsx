import { useLayoutEffect, useState } from "react";
import { applyTheme, loadTheme, themes, type Theme } from "../lib/theme";

const labels: Record<Theme, string> = {
  system: "System",
  light: "Light",
  dark: "Dark",
  sunset: "Sunset",
  ocean: "Ocean",
  berry: "Berry",
};

export default function ThemeSelect() {
  const [theme, setTheme] = useState(loadTheme);

  useLayoutEffect(() => {
    applyTheme(theme);
  }, [theme]);

  return (
    <label className="flex items-center gap-2 text-sm text-muted">
      Theme
      <select
        value={theme}
        onChange={(e) => setTheme(e.target.value as Theme)}
        className="rounded-lg border border-line bg-surface px-3 py-2 text-ink focus:outline-2 focus:outline-brand"
      >
        {themes.map((value) => (
          <option key={value} value={value}>
            {labels[value]}
          </option>
        ))}
      </select>
    </label>
  );
}
