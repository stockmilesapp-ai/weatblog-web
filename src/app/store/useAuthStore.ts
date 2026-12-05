import { create } from "zustand";
import {
  authErrorMessage,
  checkRedirectResult,
  signInWithGoogle,
  signOutUser,
  watchAuthUser,
  type AuthUser,
} from "@/features/auth/auth";

// loading: page refresh అయినప్పుడు Firebase కి user ఎవరో ఇంకా తెలియదు.
// ఈ సమయంలో login card చూపిస్తే, login అయిన user కి ఒక్క క్షణం అది మెరుస్తుంది.
export type AuthStatus = "loading" | "signed-in" | "signed-out";

export type AuthState = {
  status: AuthStatus;
  user: AuthUser | null;
  signingIn: boolean;
  error: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
};

// Persist చేయకూడదు: login session ని Firebase తానే గుర్తుంచుకుంటుంది
export const useAuthStore = create<AuthState>()((set) => ({
  status: "loading",
  user: null,
  signingIn: false,
  error: null,

  signIn: async () => {
    set({ signingIn: true, error: null });
    try {
      // విజయవంతమైతే user ని watchAuthUser (startAuthListener) set చేస్తుంది
      await signInWithGoogle();
    } catch (error) {
      set({ error: authErrorMessage(error) });
    } finally {
      set({ signingIn: false });
    }
  },

  signOut: async () => {
    await signOutUser();
  },
}));

let started = false;

// main.tsx లో ఒక్కసారే, React render కి ముందే పిలవాలి
export function startAuthListener() {
  if (started) return;
  started = true;

  watchAuthUser((user) => {
    useAuthStore.setState({
      user,
      status: user ? "signed-in" : "signed-out",
      ...(user ? { error: null } : {}),
    });
  });

  checkRedirectResult().catch((error) => {
    useAuthStore.setState({ error: authErrorMessage(error) });
  });
}
