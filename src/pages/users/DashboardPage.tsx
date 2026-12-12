import { useEffect, useState } from "react";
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
  const [filteredUsers, setFilteredUsers] = useState(users);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Store లో users మారినప్పుడు (fetch, status update) filtered list కూడా తాజాగా ఉండాలి
  useEffect(() => {
    setFilteredUsers(users);
  }, [users]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <UserFilter users={users} onFilterChange={setFilteredUsers} />
        <h1 className="text-lg font-semibold text-gray-900">Users</h1>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {loading ? (
        <p className="text-sm text-gray-500">Loading users…</p>
      ) : (
        <UserGrid users={filteredUsers} currentUserId={currentUser?.uid} />
      )}
    </div>
  );
}
