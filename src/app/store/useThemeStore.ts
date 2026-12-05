import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export const themes = ["light", "dark", "sunset", "ocean", "berry"] as const;

export type Theme = (typeof themes)[number];

// Menu లో చూపించే పేర్లు. కొత్త theme add చేస్తే ఇక్కడ పేరు లేకపోతే TypeScript error ఇస్తుంది
export const themeLabels: Record<Theme, string> = {
  light: "Light",
  dark: "Dark",
  sunset: "Sunset",
  ocean: "Ocean",
  berry: "Berry",
};

const DEFAULT_THEME: Theme = "light";

// index.html లోని script కూడా ఇదే key చదువుతుంది: మార్చితే అక్కడా మార్చాలి
const STORAGE_KEY = "weatblog-theme";
// పాత version plain text గా save చేసిన key
const LEGACY_KEY = "theme";

type ThemeState = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
};

function isTheme(value: unknown): value is Theme {
  return themes.includes(value as Theme);
}

// <html data-theme="..."> మారితే index.css లోని రంగులు మారతాయి
function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: DEFAULT_THEME,
      setTheme: (theme) => {
        applyTheme(theme);
        set({ theme });
      },
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      // theme మాత్రమే save: functions కాదు
      partialize: (state) => ({ theme: state.theme }),
      // Save అయిన value list లో లేకపోతే (ఉదా: పాత "system") default
      merge: (persisted, current) => {
        const saved = (persisted as Partial<ThemeState> | undefined)?.theme;
        return { ...current, theme: isTheme(saved) ? saved : current.theme };
      },
      // Page load: save అయిన theme చదివిన వెంటనే apply
      onRehydrateStorage: () => (state) => {
        if (state) applyTheme(state.theme);
      },
    },
  ),
);

// పాత "theme" key ని ఒక్కసారి కొత్త key లోకి మార్చి, పాతది తీసేయాలి
try {
  const legacy = localStorage.getItem(LEGACY_KEY);
  if (legacy !== null) {
    localStorage.removeItem(LEGACY_KEY);
    if (isTheme(legacy) && localStorage.getItem(STORAGE_KEY) === null) {
      useThemeStore.getState().setTheme(legacy);
    }
  }
} catch {
  // storage లేకపోయినా app పని చేయాలి
}
