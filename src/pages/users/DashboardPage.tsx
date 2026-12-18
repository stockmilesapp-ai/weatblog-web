import { useEffect, useMemo, useState } from "react";
import { useAuthStore } from "@/app/store/useAuthStore";
import { UserFilter } from "@/features/users/components/UserFilter";
import { UserGrid } from "@/features/users/components/UserGrid";
import { useUsersStore } from "@/features/users/useUsersStore";

export default function DashboardPage() {
  const users = useUsersStore((state) => state.users);
  const loading = useUsersStore((state) => state.loading);
  const error = useUsersStore((state) => state.error);
  const fetchUsers = useUsersStore((state) => state.fetchUsers);
  const currentUser = useAuthStore((state) => state.user);
  // Writers (Studio requests, approve) | Readers (comment కోసం login అయినవాళ్ళు, block చేయొచ్చు)
  const [tab, setTab] = useState<"writers" | "readers">("writers");
  const tabUsers = useMemo(
    () => users.filter((u) => (tab === "readers" ? u.role === "reader" : u.role !== "reader")),
    [users, tab],
  );
  const readerCount = users.filter((u) => u.role === "reader").length;
  const [filteredUsers, setFilteredUsers] = useState(tabUsers);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Store లో users మారినప్పుడు (fetch, status update) filtered list కూడా తాజాగా ఉండాలి
  useEffect(() => {
    setFilteredUsers(tabUsers);
  }, [tabUsers]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <UserFilter key={tab} users={tabUsers} onFilterChange={setFilteredUsers} />
        <h1 className="text-lg font-semibold text-gray-900">Users</h1>
      </div>
      <div role="tablist" aria-label="User type" className="flex gap-2">
        {(
          [
            ["writers", `Writers (${users.length - readerCount})`],
            ["readers", `Readers (${readerCount})`],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            onClick={() => setTab(value)}
            className="cursor-pointer rounded-full border border-line px-3 py-1 text-sm text-muted aria-selected:border-brand aria-selected:bg-brand aria-selected:text-on-brand"
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "readers" && (
        <p className="text-sm text-muted">
          Readers signed in to comment. Suspend stops them from commenting; their old comments stay until you delete them.
        </p>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
      {loading ? (
        <p className="text-sm text-gray-500">Loading users…</p>
      ) : (
        <UserGrid users={filteredUsers} currentUserId={currentUser?.uid} />
      )}
    </div>
  );
}
