import { LogOut } from "lucide-react";
import { useAuthStore } from "../store/useAuthStore";

// Header కుడివైపు: login అయిన user photo + Sign out. Store ని app layer లోనే వాడతాం
export function UserMenu() {
  const user = useAuthStore((state) => state.user);
  const signOut = useAuthStore((state) => state.signOut);
  if (!user) return null;

  const name = user.name ?? user.email ?? "";

  return (
    <>
      {user.photoURL ? (
        // Google photos కి referrer పంపితే కొన్నిసార్లు 403 వస్తుంది
        <img
          src={user.photoURL}
          alt={name}
          title={name}
          referrerPolicy="no-referrer"
          className="size-8 rounded-full ring-1 ring-line"
        />
      ) : (
        <span
          title={name}
          className="flex size-8 items-center justify-center rounded-full bg-page text-sm font-semibold text-ink ring-1 ring-line"
        >
          {(name || "?").charAt(0).toUpperCase()}
        </span>
      )}
      <button
        type="button"
        onClick={signOut}
        title="Sign out"
        className="inline-flex cursor-pointer items-center gap-1.5 rounded px-2 py-1.5 text-sm font-medium text-muted transition-colors hover:bg-page hover:text-ink focus-visible:outline-2 focus-visible:outline-brand"
      >
        <LogOut className="size-4" aria-hidden="true" />
        <span className="hidden sm:inline">Sign out</span>
      </button>
    </>
  );
}
