import { FirebaseError } from "firebase/app";
import {
  GoogleAuthProvider,
  getAuth,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from "firebase/auth";
import { app } from "@/shared/lib/firebase";

// Firebase Auth ని ఇక్కడ మాత్రమే వాడాలి: మిగతా app అంతా useAuthStore ద్వారా
export const auth = getAuth(app);

const provider = new GoogleAuthProvider();
// ఒకటి కంటే ఎక్కువ Google accounts ఉంటే ప్రతిసారీ ఎంచుకునే అవకాశం
provider.setCustomParameters({ prompt: "select_account" });

// Store లో Firebase User object కాకుండా ఈ plain fields మాత్రమే
export type AuthUser = {
  uid: string;
  name: string | null;
  email: string | null;
  photoURL: string | null;
};

function toAuthUser(user: User): AuthUser {
  return {
    uid: user.uid,
    name: user.displayName,
    email: user.email,
    photoURL: user.photoURL,
  };
}

// Popup ముందు: user అదే page లో ఉంటాడు. Popup block అయితే (in-app browsers) redirect.
// రెండిట్లోనూ login అయ్యాక user మొదలుపెట్టిన URL కే తిరిగి వస్తాడు.
export async function signInWithGoogle(): Promise<void> {
  try {
    await signInWithPopup(auth, provider);
  } catch (error) {
    if (
      error instanceof FirebaseError &&
      (error.code === "auth/popup-blocked" ||
        error.code === "auth/operation-not-supported-in-this-environment")
    ) {
      await signInWithRedirect(auth, provider);
      return;
    }
    throw error;
  }
}

export function signOutUser(): Promise<void> {
  return signOut(auth);
}

// Login / logout / page refresh: ప్రతిసారీ callback వస్తుంది. Unsubscribe function return
export function watchAuthUser(callback: (user: AuthUser | null) => void) {
  return onAuthStateChanged(auth, (user) => callback(user ? toAuthUser(user) : null));
}

// Redirect తో login అయితే, తిరిగి వచ్చాక error ఏమైనా ఉంటే ఇక్కడే తెలుస్తుంది
export async function checkRedirectResult(): Promise<void> {
  await getRedirectResult(auth);
}

// User కి చూపించే message. User తానే popup మూసేస్తే null: error చూపించకూడదు
export function authErrorMessage(error: unknown): string | null {
  const code = error instanceof FirebaseError ? error.code : "";
  switch (code) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
    case "auth/user-cancelled":
      return null;
    case "auth/network-request-failed":
      return "Couldn't reach Google. Check your internet connection and try again.";
    case "auth/operation-not-allowed":
      return "Google sign-in isn't enabled for this site yet.";
    case "auth/unauthorized-domain":
      return "Sign-in isn't allowed from this address.";
    case "auth/user-disabled":
      return "This account has been disabled.";
    default:
      return "Sign-in failed. Please try again.";
  }
}
