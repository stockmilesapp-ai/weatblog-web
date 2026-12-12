import { type Account } from "@/features/auth/auth";
import { UserCard } from "@/features/users/components/UserCard";

type UserGridProps = {
  users: Account[];
  currentUserId?: string;
};

export function UserGrid({ users, currentUserId }: UserGridProps) {
  if (users.length === 0) {
    return <p className="text-sm text-gray-500">No users found.</p>;
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {users.map((user) => (
        <UserCard
          key={user.uid}
          user={user}
          isCurrentUser={user.uid === currentUserId}
        />
      ))}
    </div>
  );
}
