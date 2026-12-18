import {
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { collection, getDocs, limit, orderBy, query } from "firebase/firestore";
import { db } from "@/shared/lib/db";
import type { Account, AuthIdentity, SignInIntent } from "@/features/auth/auth";

export async function getAllUsers(): Promise<Account[]> {
  const q = query(
    collection(db, "users"),
    orderBy("createdAt", "desc"),
    limit(100),
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => {
    const data = doc.data();
    return {
      uid: doc.id,
      displayName: data.displayName ?? null,
      photoURL: data.photoURL ?? null,
      role: data.role,
      status: data.status,
      handle: data.handle ?? null,
    };
  });
}

// users/{uid} document ఉందో లేదో చూసి, లేకపోతే సృష్టిస్తుంది:
//   intent "writer" (/studio నుంచి login) → writer + pending (admin approve చేయాలి)
//   intent "reader" (post లో comment కోసం) → reader + active (వెంటనే comment చేయొచ్చు)
// AuthIdentity లో పేరు "name" గా ఉంది, Firestore లో "displayName" గా దాస్తాం
// Firestore నుండి వచ్చిన Account ని తిరిగి ఇస్తుంది, role/status store లో దాచుకోవడానికి
export async function ensureUser(user: AuthIdentity, intent: SignInIntent): Promise<Account> {
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);

  if (!snap.exists()) {
    // మొదటి login: rules ఈ రూపం తప్ప ఇంకేదీ allow చేయవు
    const account: Account = {
      uid: user.uid,
      displayName: user.name ?? null,
      photoURL: user.photoURL ?? null,
      role: intent === "writer" ? "writer" : "reader",
      status: intent === "writer" ? "pending" : "active",
      handle: null,
    };
    await setDoc(ref, {
      displayName: account.displayName,
      photoURL: account.photoURL,
      role: account.role,
      status: account.status,
      handle: account.handle,
      createdAt: serverTimestamp(),
      lastLoginAt: serverTimestamp(),
    });
    return account;
  }

  // ఇప్పటికే ఉంది: last login మాత్రమే update. Google లో పేరు/photo మారితే అవి కూడా
  const data = snap.data();
  const changes: Record<string, unknown> = { lastLoginAt: serverTimestamp() };
  if (data.displayName !== (user.name ?? null)) {
    changes.displayName = user.name ?? null;
  }
  if (data.photoURL !== (user.photoURL ?? null)) {
    changes.photoURL = user.photoURL ?? null;
  }
  await updateDoc(ref, changes);

  return {
    uid: user.uid,
    displayName: user.name ?? null,
    photoURL: user.photoURL ?? null,
    role: data.role,
    status: data.status,
    handle: data.handle ?? null,
  };
}

// uid తో ఒక్క account ని చదవాలి: router loader లో role check చేయడానికి
export async function getAccount(uid: string): Promise<Account | null> {
  const snap = await getDoc(doc(db, "users", uid));
  if (!snap.exists()) return null;

  const data = snap.data();
  return {
    uid,
    displayName: data.displayName ?? null,
    photoURL: data.photoURL ?? null,
    role: data.role,
    status: data.status,
    handle: data.handle ?? null,
  };
}

/** Reader → writer request: Studio లో "Request to become a writer" (admin approve చేయాలి) */
export async function requestWriterRole(uid: string): Promise<void> {
  await updateDoc(doc(db, "users", uid), { role: "writer", status: "pending" });
}

// Users dashboard నుండి status మార్చడానికి: pending → active, active ↔ blocked
export async function updateUserStatus(
  uid: string,
  status: Account["status"],
): Promise<void> {
  await updateDoc(doc(db, "users", uid), { status });
}

/** Handle వేరే writer ది: user కి చూపించే message తో */
export class HandleTakenError extends Error {
  constructor() {
    super("This link is already taken. Please choose another.");
    this.name = "HandleTakenError";
  }
}

/**
 * @handle తీసుకోవడం / మార్చడం: ఒకే transaction లో
 *   handles/{next} = { uid }   (doc id = handle, కాబట్టి ఇద్దరికి ఒకటే రాదు)
 *   users/{uid}.handle = next
 *   handles/{prev} delete      (పాత పేరు వెంటనే free)
 * Rules (firestore.rules → handles, users) ఇదే రూపం తప్ప ఏదీ allow చేయవు. Active writers మాత్రమే.
 */
export async function claimHandle(uid: string, next: string): Promise<void> {
  const userRef = doc(db, "users", uid);
  const nextRef = doc(db, "handles", next);

  await runTransaction(db, async (tx) => {
    const user = await tx.get(userRef);
    const prev = (user.data()?.handle as string | null | undefined) ?? null;
    if (prev === next) return;

    const taken = await tx.get(nextRef);
    if (taken.exists() && taken.data().uid !== uid) throw new HandleTakenError();

    tx.set(nextRef, { uid });
    tx.update(userRef, { handle: next });
    if (prev) tx.delete(doc(db, "handles", prev));
  });
}
