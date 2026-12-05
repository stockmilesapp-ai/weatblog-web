import { Link } from "react-router";
import ThemeSelect from "@/shared/ui/ThemeSelect";
import { useAuthStore } from "../store/useAuthStore";
import { GoogleLoginCard } from "@/shared/ui/cards/GoogleLogin";

export default function AdminLayout() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between border-b border-line bg-surface px-4 py-3">
        <Link to="/admin" className="text-xl font-semibold text-brand">
          WeAtBlog <span className="text-sm font-normal text-muted">Admin</span>
        </Link>
        <ThemeSelect />
      </header>

      <div className="flex flex-1 flex-col md:flex-row">
        {isAuthenticated ? (
          <div>
            <div>I am admin login</div>
          </div>
        ) : (
          <GoogleLoginCard />
        )}
      </div>
    </div>
  );
}
