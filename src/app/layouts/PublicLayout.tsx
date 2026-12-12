import { NavLink, Outlet, ScrollRestoration } from "react-router";
import { Header } from "@/shared/ui/fields/Header";

export default function PublicLayout() {
  return (
    <div className="min-h-dvh">
      <Header>
        <NavLink
          to="/story"
          className={({ isActive }) =>
            `text-sm font-medium hover:text-brand ${isActive ? "text-brand" : "text-ink"}`
          }
        >
          WeAtBlog Story
        </NavLink>
      </Header>
      <main className="mx-auto max-w-3xl px-4 py-10">
        <Outlet />
      </main>
      {/* Back నొక్కితే అదే scroll position (feed, writer page lists) */}
      <ScrollRestoration />
    </div>
  );
}
