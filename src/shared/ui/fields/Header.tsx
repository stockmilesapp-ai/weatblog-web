import { Link } from "react-router";
import ThemeSelect from "@/shared/ui/ThemeSelect";
import { WeAtBlogLogo } from "../logo";

export function Header() {
  return (
    <header className="flex items-center justify-between border-b border-line bg-surface px-4 py-3">
      <Link to="/" className="text-xl font-semibold text-brand">
        <WeAtBlogLogo />
      </Link>
      <ThemeSelect />
    </header>
  );
}
