import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  setDoc,
  startAfter,
  orderBy,
  query,
  serverTimestamp,
  where,
  writeBatch,
  type DocumentData,
  type QueryDocumentSnapshot,
  type WriteBatch,
} from "firebase/firestore";
import { db } from "@/shared/lib/db";
import { smallImageId } from "@/features/images/images";
import { makeSlug, type CardFields } from "./postFields";

// Firestore లో ఒక post:
//   posts/{postId}            card: title, slug, excerpt, cover, status, dates …
//   posts/{postId}/body/main  { html, updatedAt }   ← పెద్ద HTML విడిగా: list లో download కాదు
//                             code post: { html, css, source, updatedAt }
//   posts/{postId}/revisions  code post పాత versions (చివరి 5)
//   drafts/{postId}           upload అయిన image ids (save తర్వాత పోతుంది)
//   categories/{name}         ఇప్పటివరకు publish అయిన categories (dropdown కోసం, publish లో automatic)
//   images/{id}, images/{id}_sm

export type PostStatus = "draft" | "published";
/** rich: Tiptap editor (Hemitha). html: Code mode (Monaco + Tailwind) */
export type PostFormat = "rich" | "html";

export type Post = CardFields & {
  id: string;
  ownerUid: string;
  title: string;
  slug: string | null;
  status: PostStatus;
  format: PostFormat;
  /** Writer ఇచ్చిన topics (lowercase, max 5). పాత posts కి [] */
  tags: string[];
  /** ఒక post కి ఒక category (lowercase, tag లాగే). పాత posts కి null */
  category: string | null;
  /** Writer comments ఆపేశాడా (లేకపోతే open) */
  commentsClosed: boolean;
  createdAt: Date | null;
  updatedAt: Date | null;
  publishedAt: Date | null;
};

const POST_ID = /^[A-Za-z0-9]{20}$/;
export const isPostId = (id: string | undefined): id is string =>
  !!id && POST_ID.test(id);

/** కొత్త post id: browser లోనే, ఇంకా ఏమీ write కాదు */
export const newPostId = () => doc(collection(db, "posts")).id;

const postRef = (id: string) => doc(db, "posts", id);
const bodyRef = (id: string) => doc(db, "posts", id, "body", "main");
const draftRef = (id: string) => doc(db, "drafts", id);

const toDate = (value: unknown) =>
  value instanceof Timestamp ? value.toDate() : null;

function toPost(id: string, data: DocumentData): Post {
  return {
    id,
    ownerUid: data.ownerUid,
    title: data.title ?? "",
    slug: data.slug ?? null,
    status: data.status ?? "draft",
    format: data.format === "html" ? "html" : "rich",
    tags: Array.isArray(data.tags) ? data.tags : [],
    category: typeof data.category === "string" ? data.category : null,
    commentsClosed: data.commentsClosed === true,
    excerpt: data.excerpt ?? "",
    coverImageId: data.coverImageId ?? null,
    imageIds: data.imageIds ?? [],
    wordCount: data.wordCount ?? 0,
    readingMinutes: data.readingMinutes ?? 1,
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
    publishedAt: toDate(data.publishedAt),
  };
}

// ---------- Studio: edit ----------

export type PostBody = { html: string; css: string; source: string };
export type EditablePost = { post: Post | null } & PostBody;

const EMPTY_BODY: PostBody = { html: "", css: "", source: "" };

function toBody(data: DocumentData | undefined): PostBody {
  return {
    html: (data?.html as string | undefined) ?? "",
    css: (data?.css as string | undefined) ?? "",
    source: (data?.source as string | undefined) ?? "",
  };
}

/** Edit page: post లేకపోతే కొత్తది (post: null). వేరే writer ది అయితే error */
export async function loadPostForEdit(
  postId: string,
  uid: string,
): Promise<EditablePost> {
  const snap = await getDoc(postRef(postId));
  if (!snap.exists()) return { post: null, ...EMPTY_BODY };

  const post = toPost(snap.id, snap.data());
  if (post.ownerUid !== uid) throw new Error("This post belongs to another writer.");

  const body = await getDoc(bodyRef(postId));
  return { post, ...toBody(body.data()) };
}

export type SaveInput = {
  postId: string;
  ownerUid: string;
  title: string;
  html: string;
  fields: CardFields;
  status: PostStatus;
  format: PostFormat;
  tags: string[];
  category: string | null;
  commentsClosed: boolean;
  /** Code post మాత్రమే: compile అయిన Tailwind CSS, writer రాసిన అసలు document */
  css?: string;
  source?: string;
  /** ఇప్పటికే Firestore లో ఉన్న post (మొదటి save అయితే null) */
  previous: Post | null;
  /** Save / Publish button: వాడని images ని తీసేయాలి. Autosave లో వద్దు (undo తో తిరిగి రావచ్చు) */
  cleanup: boolean;
};

/**
 * ఒకే batch: post card + body + (cleanup అయితే) వాడని images, drafts doc delete.
 * అన్నీ పడతాయి, లేదా ఏదీ పడదు.
 */
export async function savePost(input: SaveInput): Promise<Post> {
  const { postId, ownerUid, title, html, fields, status, format, tags, category, commentsClosed, previous } = input;
  const now = serverTimestamp();

  // Slug మొదటి publish లో ఒక్కసారే: title మారినా పాత links పనిచేయాలి
  const slug =
    previous?.slug ?? (status === "published" ? makeSlug(title, postId) : null);

  const firstPublish = status === "published" && !previous?.publishedAt;

  const card = {
    title,
    slug,
    status,
    tags,
    category,
    commentsClosed,
    excerpt: fields.excerpt,
    coverImageId: fields.coverImageId,
    imageIds: fields.imageIds,
    wordCount: fields.wordCount,
    readingMinutes: fields.readingMinutes,
    updatedAt: now,
  };
  const body =
    format === "html"
      ? { html, css: input.css ?? "", source: input.source ?? "", updatedAt: now }
      : { html, updatedAt: now };

  const batch = writeBatch(db);
  if (previous) {
    // ownerUid, createdAt ఎప్పుడూ మారవు (rules కూడా అదే check చేస్తాయి)
    // publishedAt మొదటి publish లో ఒక్కసారే: unpublish / మళ్ళీ publish చేసినా అసలు తేదీ
    batch.update(postRef(postId), firstPublish ? { ...card, publishedAt: now } : card);
  } else {
    batch.set(postRef(postId), {
      ...card,
      ownerUid,
      format,
      createdAt: now,
      publishedAt: firstPublish ? now : null,
    });
  }
  batch.set(bodyRef(postId), body);

  if (input.cleanup) {
    const unused = await unusedImageIds(postId, previous, fields.imageIds);
    deleteImages(batch, unused);
    batch.delete(draftRef(postId));
    // F16: Save / Publish లో code post version దాచడం (autosave లో కాదు)
    if (format === "html" && input.source) {
      batch.set(doc(revisionsRef(postId)), { title, source: input.source, savedAt: now });
    }
  }

  await batch.commit();
  if (status === "published" && category) void registerCategory(category);
  if (input.cleanup && format === "html") {
    pruneRevisions(postId).catch((e) => console.warn("Revision cleanup skipped", e));
  }

  const saved = new Date();
  return {
    id: postId,
    ownerUid,
    title,
    slug,
    status,
    format,
    tags,
    category,
    commentsClosed,
    ...fields,
    createdAt: previous?.createdAt ?? saved,
    updatedAt: saved,
    publishedAt: firstPublish ? saved : (previous?.publishedAt ?? null),
  };
}

/** Draft లో upload అయి, ఇప్పుడు HTML లో లేని images (ముందు post లో ఉండి తీసేసినవి కూడా) */
async function unusedImageIds(
  postId: string,
  previous: Post | null,
  used: string[],
) {
  const draft = await getDoc(draftRef(postId)).catch(() => null);
  const uploaded: string[] = draft?.data()?.imageIds ?? [];
  const keep = new Set(used);
  return [...new Set([...uploaded, ...(previous?.imageIds ?? [])])].filter(
    (id) => !keep.has(id),
  );
}

function deleteImages(batch: WriteBatch, ids: string[]) {
  for (const id of ids) {
    batch.delete(doc(db, "images", id));
    batch.delete(doc(db, "images", smallImageId(id)));
  }
}

/** Post మొత్తం: card, body, images, draft */
export async function deletePost(post: Post) {
  const unused = await unusedImageIds(post.id, post, []);
  const revisions =
    post.format === "html" ? (await getDocs(revisionsRef(post.id))).docs : [];
  const batch = writeBatch(db);
  revisions.forEach((r) => batch.delete(r.ref));
  deleteImages(batch, unused);
  batch.delete(draftRef(post.id));
  batch.delete(bodyRef(post.id));
  // Comments document (లేకపోయినా delete పర్వాలేదు)
  batch.delete(doc(db, "posts", post.id, "comments", "main"));
  batch.delete(postRef(post.id));
  await batch.commit();
}

// ---------- Studio: list ----------

export async function listMyPosts(uid: string): Promise<Post[]> {
  const snap = await getDocs(
    query(
      collection(db, "posts"),
      where("ownerUid", "==", uid),
      orderBy("updatedAt", "desc"),
      limit(100),
    ),
  );
  return snap.docs.map((d) => toPost(d.id, d.data()));
}

const ABANDONED_DAYS = 7;

/**
 * B9: 7 రోజులుగా తాకని drafts: post లో వాడని images తీసేసి draft doc delete.
 * Post save కాకుండానే వదిలేసిన page (post doc లేదు) అయితే images అన్నీ పోతాయి.
 * Returns: తీసేసిన images సంఖ్య.
 */
export async function cleanupAbandonedDrafts(uid: string): Promise<number> {
  const cutoff = Timestamp.fromMillis(Date.now() - ABANDONED_DAYS * 86_400_000);
  const snap = await getDocs(
    query(
      collection(db, "drafts"),
      where("ownerUid", "==", uid),
      where("updatedAt", "<", cutoff),
      limit(20),
    ),
  );

  let removed = 0;
  for (const draft of snap.docs) {
    const postSnap = await getDoc(postRef(draft.id));
    const used = new Set<string>(
      postSnap.exists() ? (postSnap.data().imageIds ?? []) : [],
    );
    const unused = (draft.data().imageIds as string[]).filter((id) => !used.has(id));

    const batch = writeBatch(db);
    deleteImages(batch, unused);
    batch.delete(draft.ref);
    await batch.commit();
    removed += unused.length;
  }
  return removed;
}

// ---------- Readers ----------

export type Writer = {
  uid: string;
  handle: string;
  displayName: string | null;
  photoURL: string | null;
};

/** /@handle → writer. Handle లేకపోతే / writer active కాకపోతే null */
export async function getWriter(handle: string): Promise<Writer | null> {
  const handleSnap = await getDoc(doc(db, "handles", handle));
  const uid = handleSnap.data()?.uid as string | undefined;
  if (!uid) return null;

  const user = await getDoc(doc(db, "users", uid)).catch(() => null);
  if (!user?.exists() || user.data().status !== "active") return null;
  return {
    uid,
    handle,
    displayName: user.data().displayName ?? null,
    photoURL: user.data().photoURL ?? null,
  };
}

export async function listPublishedPosts(uid: string): Promise<Post[]> {
  const snap = await getDocs(
    query(
      collection(db, "posts"),
      where("ownerUid", "==", uid),
      where("status", "==", "published"),
      orderBy("publishedAt", "desc"),
      // Writer page filters, pages అన్నీ browser లోనే: ఒకేసారి అన్నీ
      limit(200),
    ),
  );
  return snap.docs.map((d) => toPost(d.id, d.data()));
}

// ---------- Categories ----------
// Writer ఇచ్చిన categories ఒక్కొక్కటి ఒక doc (id = పేరు). Dropdown ఈ collection మాత్రమే చదువుతుంది:
// అన్ని posts చదవకుండా unique list (ప్రతి category కి ఒక read).
// Rules: active writer కొత్తది create మాత్రమే చేయగలడు; ఉన్నదాన్ని మార్చలేడు, తీసేయలేడు.

const categoriesRef = collection(db, "categories");
let categoriesCache: Promise<string[]> | null = null;

export function listCategories(): Promise<string[]> {
  if (!categoriesCache) {
    categoriesCache = getDocs(categoriesRef).then((snap) => snap.docs.map((d) => d.id).sort());
    categoriesCache.catch(() => (categoriesCache = null));
  }
  return categoriesCache;
}

/** Publish తర్వాత: కొత్త category అయితే list లో చేర్చడం. ఉన్నదైతే ఏమీ చేయదు */
async function registerCategory(name: string) {
  try {
    const known = await listCategories();
    if (known.includes(name)) return;
    await setDoc(doc(categoriesRef, name), { createdAt: serverTimestamp() });
    categoriesCache = Promise.resolve([...known, name].sort());
  } catch (e) {
    // ఇంకొకరు అదే క్షణంలో create చేస్తే rules update ని ఆపుతాయి: పర్వాలేదు
    console.warn("Category not registered", name, e);
  }
}

// ---------- Home feed: అందరి published posts, cursor pagination ----------

export type FeedCursor = QueryDocumentSnapshot<DocumentData>;
export type FeedPage = { posts: Post[]; cursor: FeedCursor | null; hasMore: boolean };

/**
 * కొత్తవి ముందు. "Load more" కి ముందు page చివరి doc (cursor) ఇస్తే దాని తర్వాతి నుంచి.
 * pageSize + 1 తెస్తాం: అదనపుది వస్తే ఇంకా posts ఉన్నాయి (hasMore), దాన్ని చూపించం.
 * Indexes: status + publishedAt; tag కి tags(array-contains) + status + publishedAt;
 * categories (ఒకటి లేదా ఎక్కువ, "in" గరిష్టం 30) కి category + status + publishedAt (+ tags).
 */
export async function listLatestPosts({
  pageSize = 12,
  after = null,
  tag = null,
  categories = [],
}: {
  pageSize?: number;
  after?: FeedCursor | null;
  tag?: string | null;
  categories?: string[];
} = {}): Promise<FeedPage> {
  const snap = await getDocs(
    query(
      collection(db, "posts"),
      where("status", "==", "published"),
      ...(tag ? [where("tags", "array-contains", tag)] : []),
      ...(categories.length ? [where("category", "in", categories.slice(0, 30))] : []),
      orderBy("publishedAt", "desc"),
      ...(after ? [startAfter(after)] : []),
      limit(pageSize + 1),
    ),
  );
  const docs = snap.docs.slice(0, pageSize);
  if (import.meta.env.DEV) {
    console.debug("[feed] listLatestPosts", {
      tag,
      categories,
      after: after?.id ?? null,
      fetched: snap.size,
      shown: docs.length,
      hasMore: snap.size > pageSize,
      fromCache: snap.metadata.fromCache,
      posts: docs.map((d) => ({ id: d.id, title: d.data().title, owner: d.data().ownerUid })),
    });
  }
  return {
    posts: docs.map((d) => toPost(d.id, d.data())),
    cursor: docs.at(-1) ?? null,
    hasMore: snap.size > pageSize,
  };
}

const writerCache = new Map<string, Promise<Writer | null>>();

/** Post card పై author. Active writers మాత్రమే (blocked / pending → null, వాళ్ళ posts చూపించం) */
export function getWriterByUid(uid: string): Promise<Writer | null> {
  let cached = writerCache.get(uid);
  if (!cached) {
    cached = getDoc(doc(db, "users", uid)).then(
      (snap) => {
        const data = snap.data();
        if (!data || data.status !== "active" || !data.handle) return null;
        return {
          uid,
          handle: data.handle as string,
          displayName: data.displayName ?? null,
          photoURL: data.photoURL ?? null,
        };
      },
      // Rules: active కాని writer ని చదవనివ్వవు
      () => null,
    );
    writerCache.set(uid, cached);
  }
  return cached;
}

export async function getWriters(uids: string[]) {
  const unique = [...new Set(uids)];
  const writers = await Promise.all(unique.map(getWriterByUid));
  const map = new Map<string, Writer>();
  writers.forEach((w) => w && map.set(w.uid, w));
  if (import.meta.env.DEV) {
    const missing = unique.filter((uid) => !map.has(uid));
    console.debug("[feed] writers", { found: [...map.values()].map((w) => w.handle), missing });
  }
  return map;
}

export async function getPublishedPost(
  uid: string,
  slug: string,
): Promise<({ post: Post } & PostBody) | null> {
  const snap = await getDocs(
    query(
      collection(db, "posts"),
      where("ownerUid", "==", uid),
      where("slug", "==", slug),
      where("status", "==", "published"),
      limit(1),
    ),
  );
  const found = snap.docs[0];
  if (!found) return null;

  const body = await getDoc(bodyRef(found.id));
  return { post: toPost(found.id, found.data()), ...toBody(body.data()) };
}

// ---------- F16: Code post revisions ----------

const KEEP_REVISIONS = 5;
const revisionsRef = (postId: string) => collection(db, "posts", postId, "revisions");

export type Revision = { id: string; title: string; source: string; savedAt: Date | null };

export async function listRevisions(postId: string): Promise<Revision[]> {
  const snap = await getDocs(
    query(revisionsRef(postId), orderBy("savedAt", "desc"), limit(KEEP_REVISIONS)),
  );
  return snap.docs.map((d) => ({
    id: d.id,
    title: d.data().title ?? "",
    source: d.data().source ?? "",
    savedAt: toDate(d.data().savedAt),
  }));
}

/** చివరి 5 మాత్రమే ఉంచడం */
async function pruneRevisions(postId: string) {
  const snap = await getDocs(query(revisionsRef(postId), orderBy("savedAt", "desc")));
  const old = snap.docs.slice(KEEP_REVISIONS);
  if (!old.length) return;
  const batch = writeBatch(db);
  old.forEach((d) => batch.delete(d.ref));
  await batch.commit();
}
