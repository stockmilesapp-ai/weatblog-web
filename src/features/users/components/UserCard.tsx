import { useState } from "react";
import { type Account } from "@/features/auth/auth";
import { useUsersStore } from "@/features/users/useUsersStore";

const statusStyles: Record<Account["status"], string> = {
  active: "bg-green-100 text-green-700",
  pending: "bg-amber-100 text-amber-700",
  blocked: "bg-red-100 text-red-700",
};

const statusBorderStyles: Record<Account["status"], string> = {
  active: "ring-green-400",
  pending: "ring-red-400",
  blocked: "ring-red-400",
};

type UserCardProps = {
  user: Account;
  isCurrentUser: boolean;
};

export function UserCard({ user, isCurrentUser }: UserCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [working, setWorking] = useState(false);
  const activateUser = useUsersStore((state) => state.activateUser);
  const suspendUser = useUsersStore((state) => state.suspendUser);
  const firstName = user.displayName?.split(" ")[0] ?? "Unknown";

  async function handleStatusChange(action: () => Promise<void>) {
    setWorking(true);
    try {
      await action();
    } finally {
      setWorking(false);
    }
  }

  return (
    <article
      className={`rounded-xl bg-white p-4 transition-shadow ${
        isCurrentUser
          ? "ring-1 ring-gray-200 opacity-60"
          : `ring-2 hover:shadow-lg ${statusBorderStyles[user.status]}`
      }`}
    >
      <div className="flex items-center gap-4">
        {user.photoURL ? (
          <img
            src={user.photoURL}
            alt={user.displayName ?? "User"}
            className="h-12 w-12 flex-none rounded-full object-cover ring-1 ring-gray-200"
          />
        ) : (
          <div className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-gray-200 text-sm font-medium text-gray-600">
            {firstName.charAt(0).toUpperCase()}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-gray-900">{firstName}</p>
          <span
            className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium capitalize ${statusStyles[user.status]}`}
          >
            {user.status}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="flex-none rounded-full p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          <svg
            className={`h-5 w-5 transition-transform ${expanded ? "rotate-180" : ""}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </button>
      </div>

      {expanded && (
        <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-gray-100 pt-4 text-sm">
          <div>
            <dt className="text-gray-500">Display name</dt>
            <dd className="text-gray-900">{user.displayName ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-gray-500">UID</dt>
            <dd className="truncate text-gray-900">{user.uid}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Role</dt>
            <dd className="capitalize text-gray-900">
              {user.role.replace("_", " ")}
            </dd>
          </div>
          <div>
            <dt className="text-gray-500">Handle</dt>
            <dd className="text-gray-900">{user.handle ?? "—"}</dd>
          </div>

          {!isCurrentUser && (
            <div className="col-span-2 flex justify-end gap-2 pt-1">
              {user.status !== "active" && (
                <button
                  type="button"
                  disabled={working}
                  onClick={() => handleStatusChange(() => activateUser(user.uid))}
                  className="rounded-lg bg-green-50 px-3 py-1.5 text-xs font-medium text-green-700 hover:bg-green-100 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Activate
                </button>
              )}
              {user.status !== "blocked" && (
                <button
                  type="button"
                  disabled={working}
                  onClick={() => handleStatusChange(() => suspendUser(user.uid))}
                  className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Suspend
                </button>
              )}
            </div>
          )}
        </dl>
      )}
    </article>
  );
}
