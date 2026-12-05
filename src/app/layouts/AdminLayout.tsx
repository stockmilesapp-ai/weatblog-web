import { Suspense, useCallback, useState } from "react";
import { Outlet } from "react-router";
import {
  FileText,
  KeyRound,
  LayoutDashboard,
  Loader2,
  Settings,
} from "lucide-react";
import { GoogleLoginCard } from "@/shared/ui/cards/GoogleLogin";
import { Header } from "@/shared/ui/fields/Header";
import { SideNav, type SideNavLink } from "@/shared/ui/fields/SideNav";
import { useAuthStore } from "../store/useAuthStore";
import { useSideNavStore } from "../store/useSideNavStore";
import { UserMenu } from "./UserMenu";

const SIDE_NAV_ID = "admin-side-nav";

const links: SideNavLink[] = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/posts", label: "Posts", icon: FileText },
  { to: "/admin/settings", label: "Settings", icon: Settings },
  { to: "/admin/access", label: "Access", icon: KeyRound }, // తర్వాత admin కి మాత్రమే
];

function Spinner() {
  return (
    <div
      className="flex flex-1 items-center justify-center py-16"
      role="status"
    >
      <Loader2 className="size-6 animate-spin text-muted" aria-hidden="true" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}

export default function AdminLayout() {
  // Mobile drawer మాత్రమే: మొదట మూసి ఉండాలి. Desktop sidebar ఎప్పుడూ కనిపిస్తుంది
  const [navOpen, setNavOpen] = useState(false);
  const closeNav = useCallback(() => setNavOpen(false), []);
  // Desktop: పూర్తి sidebar లేదా icons మాత్రమే. Refresh తర్వాత కూడా గుర్తుంటుంది
  const navCollapsed = useSideNavStore((state) => state.collapsed);
  const toggleNavCollapsed = useSideNavStore((state) => state.toggleCollapsed);

  const status = useAuthStore((state) => state.status);
  const signingIn = useAuthStore((state) => state.signingIn);
  const error = useAuthStore((state) => state.error);
  const signIn = useAuthStore((state) => state.signIn);
  const signedIn = status === "signed-in";

  return (
    // h-dvh + main లో scroll: header, desktop sidebar ఎప్పుడూ కనిపిస్తాయి
    <div className="flex h-dvh flex-col">
      <Header
        isAdmin
        menu={
          signedIn
            ? {
                open: navOpen,
                controls: SIDE_NAV_ID,
                onToggle: () => setNavOpen((open) => !open),
              }
            : undefined
        }
      >
        <UserMenu />
      </Header>

      {status === "loading" && <Spinner />}

      {/* Login card అదే URL లో కనిపిస్తుంది: login అయ్యాక user అడిగిన page (ఉదా: /admin/posts) నే చూస్తాడు */}
      {status === "signed-out" && (
        <div className="flex flex-1 overflow-y-auto">
          <GoogleLoginCard
            onSignIn={signIn}
            loading={signingIn}
            error={error}
          />
        </div>
      )}

      {signedIn && (
        <div className="flex min-h-0 flex-1">
          <SideNav
            id={SIDE_NAV_ID}
            links={links}
            open={navOpen}
            onClose={closeNav}
            collapsed={navCollapsed}
            onToggleCollapsed={toggleNavCollapsed}
          />
          <main className="min-w-0 flex-1 overflow-y-auto p-4 md:p-8">
            <Suspense fallback={<Spinner />}>
              <Outlet />
            </Suspense>
          </main>
        </div>
      )}
    </div>
  );
}
