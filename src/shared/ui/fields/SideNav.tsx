import { useEffect } from "react";
import { NavLink } from "react-router";
import {
  PanelLeftClose,
  PanelLeftOpen,
  X,
  type LucideIcon,
} from "lucide-react";
import { WeAtBlogLogo } from "../logo";
import { useAuthStore } from "@/app/store/useAuthStore";
import type { AuthUser } from "@/features/auth/auth";

export type SideNavLink = {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  checkVisible?: (user: AuthUser | null) => boolean;
};

type SideNavProps = {
  id: string;
  links: SideNavLink[];
  // Mobile drawer తెరిచి ఉందా
  open: boolean;
  onClose: () => void;
  // Desktop: icons మాత్రమే చూపించే సన్నని sidebar. Mobile drawer లో ఎప్పుడూ పూర్తి పేర్లు
  collapsed: boolean;
  onToggleCollapsed: () => void;
};

const iconButton =
  "inline-flex size-9 cursor-pointer items-center justify-center rounded text-muted transition-colors hover:bg-page hover:text-ink focus-visible:outline-2 focus-visible:outline-brand";

// Mobile: పక్కనుంచి వచ్చే drawer + backdrop. Desktop: header కింద sidebar, పూర్తిగా లేదా icons మాత్రమే
export function SideNav({
  id,
  links,
  open,
  onClose,
  collapsed,
  onToggleCollapsed,
}: SideNavProps) {
  // Escape నొక్కితే mobile drawer మూసేయాలి
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  // collapsed అయితే label కనిపించదు, కానీ screen reader కి పేరు చెప్పాలి: md:sr-only
  const labelClass = collapsed ? "md:sr-only" : "";

  // Store ని ఒక్కసారే subscribe చేయాలి: role రాగానే nav కూడా అప్‌డేట్ అవ్వాలి
  const user = useAuthStore((state) => state.user);
  const visibleLinks = links.filter(
    ({ checkVisible }) => !checkVisible || checkVisible(user),
  );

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
        className={`fixed inset-y-0 left-0 z-50 flex w-72 max-w-[80vw] flex-col border-r border-line bg-surface transition-[translate,visibility,width] duration-200 md:static md:z-auto md:translate-x-0 md:visible ${
          collapsed ? "md:w-16" : "md:w-56"
        } ${open ? "visible translate-x-0" : "invisible -translate-x-full"}`}
      >
        {/* Drawer header: mobile లో మాత్రమే. Desktop లో పైన main header ఉంది */}
        <div className="flex items-center justify-between border-b border-line px-4 py-3 md:hidden">
          <WeAtBlogLogo isStudio />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className={`-mr-2 ${iconButton}`}
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <nav
          aria-label="Studio"
          className="flex flex-1 flex-col gap-1 overflow-y-auto overflow-x-hidden p-3"
        >
          {visibleLinks.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              // collapsed లో mouse పెడితే పేరు కనిపించాలి
              title={collapsed ? label : undefined}
              // Link నొక్కగానే mobile drawer మూసేయాలి (desktop లో ఏ ప్రభావం లేదు)
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-brand ${
                  collapsed ? "md:justify-center md:px-0" : ""
                } ${
                  isActive
                    ? "bg-page text-brand"
                    : "text-muted hover:bg-page hover:text-ink"
                }`
              }
            >
              <Icon className="size-5 shrink-0" aria-hidden="true" />
              <span className={labelClass}>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Collapse toggle: desktop లో మాత్రమే (mobile లో X button ఉంది) */}
        <div
          className={`hidden border-t border-line p-3 md:flex ${
            collapsed ? "justify-center" : "justify-end"
          }`}
        >
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label={collapsed ? "Expand side menu" : "Collapse side menu"}
            aria-expanded={!collapsed}
            aria-controls={id}
            title={collapsed ? "Expand" : "Collapse"}
            className={iconButton}
          >
            {collapsed ? (
              <PanelLeftOpen className="size-5" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="size-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
