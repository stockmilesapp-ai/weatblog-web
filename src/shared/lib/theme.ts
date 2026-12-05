export const themes = [
  "light",
  "dark",
  "sunset",
  "ocean",
  "berry",
] as const;

export type Theme = (typeof themes)[number];

const KEY = "theme";

// Saved value జాబితాలో లేకపోతే "light"
export function loadTheme(): Theme {
  try {
    const saved = localStorage.getItem(KEY);
    return themes.find((theme) => theme === saved) ?? "light";
  } catch {
    return "light";
  }
}

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // storage లేకపోయినా theme మారాలి
  }
}
