import type { ReactNode } from "react";
import { Link } from "react-router";
import { Menu } from "lucide-react";
import ThemeSelect from "@/shared/ui/ThemeSelect";
import { WeAtBlogLogo } from "../logo";

type HeaderProps = {
  isStudio?: boolean;
  // Menu button: side nav ఉన్న layouts (studio) మాత్రమే పంపుతాయి. లేకపోతే button కనిపించదు
  menu?: { open: boolean; controls: string; onToggle: () => void };
  // కుడివైపు ThemeSelect తర్వాత: ఉదా. studio లో avatar + Sign out
  children?: ReactNode;
  // Logo పక్కన (ఎడమ వైపు): ఉదా. reader pages లో Story link, @writer
  nav?: ReactNode;
};

// shared/ui: store ని import చేయకూడదు. కావాల్సినవి props / children ద్వారా layout ఇస్తుంది
export function Header({ isStudio = false, menu, children, nav }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-surface px-4 py-3">
      <div className="flex min-w-0 items-center gap-2">
        {menu && (
          <button
            type="button"
            onClick={menu.onToggle}
            aria-label={menu.open ? "Close menu" : "Open menu"}
            aria-expanded={menu.open}
            aria-controls={menu.controls}
            className="-ml-2 inline-flex size-9 cursor-pointer items-center justify-center rounded text-ink transition-colors hover:bg-page focus-visible:outline-2 focus-visible:outline-brand md:hidden"
          >
            <Menu className="size-5" aria-hidden="true" />
          </button>
        )}
        <Link to={isStudio ? "/studio" : "/"} className="text-ink">
          <WeAtBlogLogo isStudio={isStudio} />
        </Link>
        {nav}
      </div>

      <div className="flex items-center gap-3">
        <ThemeSelect />
        {children}
      </div>
    </header>
  );
}
