import { create } from "zustand";
import { getAllUsers, updateUserStatus } from "@/features/account/account";
import { type Account } from "@/features/auth/auth";

export type UsersState = {
  users: Account[];
  loading: boolean;
  error: string | null;
  fetchUsers: () => Promise<void>;
  activateUser: (uid: string) => Promise<void>;
  suspendUser: (uid: string) => Promise<void>;
};

// Users dashboard కి కావాల్సిన data, operations అన్నీ ఇక్కడే: list, status మార్పులు
export const useUsersStore = create<UsersState>()((set, get) => ({
  users: [],
  loading: false,
  error: null,

  fetchUsers: async () => {
    set({ loading: true, error: null });
    try {
      const users = await getAllUsers();
      set({ users, loading: false });
    } catch (error) {
      console.error("fetchUsers failed", error);
      set({
        loading: false,
        error: "Couldn't load users. Please try again.",
      });
    }
  },

  // pending → active
  activateUser: async (uid) => {
    await setStatus(uid, "active", set, get);
  },

  // active/pending → blocked
  suspendUser: async (uid) => {
    await setStatus(uid, "blocked", set, get);
  },
}));

// Firestore update అయ్యాక local list కూడా అదే uid కి తక్షణం అప్‌డేట్ అవ్వాలి,
// అంటే refetch చేయాల్సిన అవసరం లేదు
async function setStatus(
  uid: string,
  status: Account["status"],
  set: (partial: Partial<UsersState>) => void,
  get: () => UsersState,
) {
  await updateUserStatus(uid, status);
  set({
    users: get().users.map((user) =>
      user.uid === uid ? { ...user, status } : user,
    ),
  });
}
