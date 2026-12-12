import {
  Bytes,
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocFromCache,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";
import { db } from "@/shared/lib/db";
import { auth } from "@/features/auth/auth";
import { resizeImage, type ResizedImage } from "@/shared/lib/resizeImage";

// Images Firestore లోనే bytes గా దాస్తాం (Storage కాదు).
// Document limit 1 MiB: resizeImage ప్రతి image ని 700 KB లోపు ఉంచుతుంది.
//
//   images/{id}      → full (1600px)
//   images/{id}_sm   → small (400px)
//   drafts/{postId}  → imageIds: [id, ...]
//
// మూడూ ఒకే batch: అన్నీ write అవుతాయి, లేదా ఏదీ కాదు.

export type UploadedImage = {
  id: string;
  mime: ResizedImage["mime"];
  width: number;
  height: number;
  /** Upload అయిన bytes: editor లో వెంటనే చూపించడానికి (URL.createObjectURL) */
  full: Blob;
  small: Blob;
};

export const smallImageId = (id: string) => `${id}_sm`;

async function toBytes(blob: Blob): Promise<Bytes> {
  return Bytes.fromUint8Array(new Uint8Array(await blob.arrayBuffer()));
}

export async function uploadImage(
  file: File,
  postId: string,
): Promise<UploadedImage> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("Sign in to upload images");

  const resized = await resizeImage(file);
  const [fullBytes, smallBytes] = await Promise.all([
    toBytes(resized.full),
    toBytes(resized.small),
  ]);

  // Id browser లోనే: ఇంకా ఏమీ write కాలేదు
  const id = doc(collection(db, "images")).id;

  const common = {
    ownerUid: uid,
    postId,
    mime: resized.mime,
    createdAt: serverTimestamp(),
  };

  const batch = writeBatch(db);

  batch.set(doc(db, "images", id), {
    ...common,
    variant: "full",
    width: resized.width,
    height: resized.height,
    bytes: fullBytes,
  });

  batch.set(doc(db, "images", smallImageId(id)), {
    ...common,
    variant: "small",
    bytes: smallBytes,
  });

  // Draft మొదటి image తో పుడుతుంది; తర్వాత images arrayUnion తో కలుస్తాయి
  batch.set(
    doc(db, "drafts", postId),
    {
      ownerUid: uid,
      imageIds: arrayUnion(id),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );

  await batch.commit();

  // మన దగ్గరే bytes ఉన్నాయి: వెంటనే చూపించడానికి download అవసరం లేదు
  rememberUrl(id, resized.full);
  rememberUrl(smallImageId(id), resized.small);

  return {
    id,
    mime: resized.mime,
    width: resized.width,
    height: resized.height,
    full: resized.full,
    small: resized.small,
  };
}

// ---------- loadImageUrl ----------
// id → blob URL. Promise ని దాస్తాం (URL కాదు): ఒకే id ని ఒకేసారి 5 చోట్ల అడిగినా ఒక్క download.
// Images ఎప్పుడూ మారవు (rules: update false), కాబట్టి cache ఎప్పుడూ పాతబడదు.
const urlCache = new Map<string, Promise<string>>();

function rememberUrl(id: string, blob: Blob) {
  if (!urlCache.has(id)) {
    urlCache.set(id, Promise.resolve(URL.createObjectURL(blob)));
  }
}

async function fetchImageUrl(id: string): Promise<string> {
  const ref = doc(db, "images", id);
  // ముందు local cache (IndexedDB): page reload తర్వాత కూడా మళ్ళీ download కాదు
  const snap = await getDocFromCache(ref).catch(() => getDoc(ref));
  if (!snap.exists()) throw new Error(`Image not found: ${id}`);

  const data = snap.data();
  if (!(data.bytes instanceof Bytes)) throw new Error(`Image has no bytes: ${id}`);

  // new Uint8Array(...): Blob కి ArrayBuffer తో ఉన్న copy కావాలి (TS: SharedArrayBuffer కాదు)
  const blob = new Blob([new Uint8Array(data.bytes.toUint8Array())], { type: data.mime });
  return URL.createObjectURL(blob);
}

/** images/{id} (లేదా smallImageId(id)) ని <img src> కి పనికొచ్చే blob URL గా ఇస్తుంది. */
export function loadImageUrl(id: string): Promise<string> {
  let url = urlCache.get(id);
  if (!url) {
    url = fetchImageUrl(id);
    // Fail అయితే cache లో ఉంచకూడదు: తర్వాత మళ్ళీ ప్రయత్నించగలగాలి
    url.catch(() => urlCache.delete(id));
    urlCache.set(id, url);
  }
  return url;
}
