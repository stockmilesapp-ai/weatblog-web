import { useEffect } from "react";
import { NavLink } from "react-router";
import { X } from "lucide-react";
import { WeAtBlogLogo } from "../logo";

export type SideNavLink = { to: string; label: string; end?: boolean };

type SideNavProps = {
  id: string;
  links: SideNavLink[];
  // Mobile drawer తెరిచి ఉందా. Desktop (md+) లో ఎప్పుడూ కనిపిస్తుంది, దీనితో సంబంధం లేదు
  open: boolean;
  onClose: () => void;
};

// Mobile: పక్కనుంచి వచ్చే drawer + backdrop. Desktop: header కింద ఎప్పుడూ ఉండే sidebar
export function SideNav({ id, links, open, onClose }: SideNavProps) {
  // Escape నొక్కితే drawer మూసేయాలి
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  return (
    <>
      {/* Backdrop: drawer బయట tap చేస్తే మూసేయాలి */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-black/40 transition-opacity md:hidden ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      {/* మూసి ఉన్నప్పుడు invisible: లేకపోతే కనిపించని links కి Tab తో focus వెళ్తుంది */}
      <aside
        id={id}
        className={`fixed inset-y-0 left-0 z-50 flex w-72 max-w-[80vw] flex-col border-r border-line bg-surface transition-[translate,visibility] duration-200 md:static md:z-auto md:w-56 md:translate-x-0 md:visible ${
          open ? "visible translate-x-0" : "invisible -translate-x-full"
        }`}
      >
        {/* Drawer header: mobile లో మాత్రమే. Desktop లో పైన main header ఉంది */}
        <div className="flex items-center justify-between border-b border-line px-4 py-3 md:hidden">
          <WeAtBlogLogo isAdmin />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="-mr-2 inline-flex size-9 cursor-pointer items-center justify-center rounded text-ink transition-colors hover:bg-page focus-visible:outline-2 focus-visible:outline-brand"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Admin" className="flex flex-col gap-1 overflow-y-auto p-3">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              // Link నొక్కగానే mobile drawer మూసేయాలి (desktop లో ఏ ప్రభావం లేదు)
              onClick={onClose}
              className={({ isActive }) =>
                `rounded px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-brand ${
                  isActive
                    ? "bg-page text-brand"
                    : "text-muted hover:bg-page hover:text-ink"
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
}
