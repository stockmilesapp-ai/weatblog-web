import { Timestamp, deleteField, doc, getDoc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { db } from "@/shared/lib/db";

// ఒక post comments అన్నీ ఒకే document లో: posts/{postId}/comments/main
//   { items: { <id>: { uid, name, photo, handle, html, at } }, lastId, updatedAt }
// lastId: ఈ write లో జోడించిన / తీసేసిన comment (rules దాన్నే check చేస్తాయి). గరిష్టం 50.

export const MAX_COMMENTS = 50;
/** Text అక్షరాలు (formatting లెక్కలోకి రాదు) */
export const MAX_COMMENT_CHARS = 1000;
/** Formatting తో కలిపి HTML (rules లో కూడా ఇదే) */
export const MAX_COMMENT_HTML = 3000;

export type PostComment = {
  id: string;
  uid: string;
  name: string | null;
  photo: string | null;
  /** Writer అయితే: "Writer" badge, /@handle link */
  handle: string | null;
  html: string;
  at: Date | null;
};

export type CommentAuthor = { uid: string; name: string | null; photo: string | null; handle: string | null };

const commentsRef = (postId: string) => doc(db, "posts", postId, "comments", "main");

/** కొత్తవి ముందు */
export async function loadComments(postId: string): Promise<PostComment[]> {
  const snap = await getDoc(commentsRef(postId));
  const items = (snap.data()?.items ?? {}) as Record<string, Record<string, unknown>>;
  return Object.entries(items)
    .map(([id, c]) => ({
      id,
      uid: String(c.uid ?? ""),
      name: typeof c.name === "string" ? c.name : null,
      photo: typeof c.photo === "string" ? c.photo : null,
      handle: typeof c.handle === "string" ? c.handle : null,
      html: typeof c.html === "string" ? c.html : "",
      at: c.at instanceof Timestamp ? c.at.toDate() : null,
    }))
    .sort((a, b) => (b.at?.getTime() ?? 0) - (a.at?.getTime() ?? 0));
}

const ID_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

function newCommentId() {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, (b) => ID_CHARS[b % ID_CHARS.length]).join("");
}

/**
 * మొదటి comment document ని create చేస్తుంది, తర్వాతివి merge.
 * name, photo: Google sign-in నుంచి (rules token తో పోల్చి చూస్తాయి).
 */
export async function addComment(postId: string, author: CommentAuthor, html: string): Promise<PostComment> {
  const id = newCommentId();
  await setDoc(
    commentsRef(postId),
    {
      items: {
        [id]: {
          uid: author.uid,
          name: author.name,
          photo: author.photo,
          handle: author.handle,
          html,
          at: serverTimestamp(),
        },
      },
      lastId: id,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
  return { id, ...author, html, at: new Date() };
}

/** తనది, లేదా post writer / admin: ఎవరిదైనా */
export async function deleteComment(postId: string, id: string) {
  await updateDoc(commentsRef(postId), {
    [`items.${id}`]: deleteField(),
    lastId: id,
    updatedAt: serverTimestamp(),
  });
}

export const commentsDocRef = commentsRef;
