import { Suspense } from "react";
import { Link, NavLink, Outlet } from "react-router";
import ThemeSelect from "@/shared/ui/ThemeSelect";

const links = [
  { to: "/admin", label: "Dashboard", end: true },
  { to: "/admin/posts", label: "Posts" },
  { to: "/admin/settings", label: "Settings" },
  { to: "/admin/access", label: "Access" }, // తర్వాత admin కి మాత్రమే
];

export default function AdminLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between border-b border-line bg-surface px-4 py-3">
        <Link to="/admin" className="text-xl font-semibold text-brand">
          WeAtBlog <span className="text-sm font-normal text-muted">Admin</span>
        </Link>
        <ThemeSelect />
      </header>

      <div className="flex flex-1 flex-col md:flex-row">
        <nav className="flex gap-1 overflow-x-auto border-b border-line bg-surface p-2 md:w-52 md:flex-col md:border-r md:border-b-0">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm whitespace-nowrap ${
                  isActive
                    ? "bg-brand font-medium text-page"
                    : "text-muted hover:text-ink"
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <main className="flex-1 px-4 py-8 md:px-8">
          <Suspense fallback={<p className="text-muted">Loading...</p>}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
