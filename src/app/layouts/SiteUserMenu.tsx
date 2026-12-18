import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { LayoutDashboard, LogOut } from "lucide-react";
import { useAuthStore } from "../store/useAuthStore";
import { isWriterRole } from "@/features/auth/auth";
import { Avatar } from "@/shared/ui/Avatar";

// Reader pages header కుడివైపు: login అయితే photo, నొక్కితే menu (Studio: writers కి, Sign out).
// Login కాకపోతే ఏమీ లేదు: login అవసరమైనప్పుడే (comment box) అడుగుతాం.
export function SiteUserMenu() {
  const user = useAuthStore((state) => state.user);
  const signOut = useAuthStore((state) => state.signOut);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!user) return null;
  const name = user.name ?? "";

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={`Account menu for ${name || "you"}`}
        className="flex cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <Avatar name={name} photo={user.photoURL} />
      </button>
      {open && (
        <div className="absolute end-0 top-full z-40 mt-2 w-56 rounded-lg border border-line bg-surface p-1 shadow-lg">
          <p className="truncate px-3 py-2 text-sm font-semibold text-ink">{name}</p>
          {isWriterRole(user) && (
            <Link
              to="/studio"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-ink hover:bg-page"
            >
              <LayoutDashboard className="size-4" aria-hidden="true" />
              Studio
            </Link>
          )}
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              void signOut();
            }}
            className="flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-start text-sm text-ink hover:bg-page"
          >
            <LogOut className="size-4" aria-hidden="true" />
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
