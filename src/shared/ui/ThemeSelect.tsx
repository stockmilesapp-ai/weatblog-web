import { Palette } from "lucide-react";
import { themeLabels, themes, useThemeStore } from "@/app/store/useThemeStore";
import MenuSelect from "./MenuSelect";

export default function ThemeSelect() {
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);

  return (
    <MenuSelect
      icon={<Palette className="size-5" aria-hidden="true" />}
      label="Change theme"
      options={themes}
      labels={themeLabels}
      value={theme}
      onChange={setTheme}
    />
  );
}
