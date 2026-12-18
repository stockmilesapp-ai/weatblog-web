import type { Node as PMNode } from "@tiptap/pm/model";
import { IMAGE_NODE } from "@/features/editor/imageUploads";

// Card కోసం fields: save చేసేటప్పుడు editor content నుంచే లెక్కిస్తాం.
// Writer విడిగా ఏమీ నింపనక్కర్లేదు.

export const TITLE_MAX = 150;
const EXCERPT_MAX = 200;
const WORDS_PER_MINUTE = 200;

export type CardFields = {
  excerpt: string;
  coverImageId: string | null;
  imageIds: string[];
  wordCount: number;
  readingMinutes: number;
};

export type ImageState = { pending: number; failed: number };

export function cardFields(doc: PMNode): CardFields {
  const imageIds: string[] = [];
  let excerpt = "";

  doc.descendants((node) => {
    if (node.type.name === IMAGE_NODE && node.attrs.imageId) {
      imageIds.push(node.attrs.imageId as string);
    }
    // మొదటి నిజమైన paragraph: card లో చిన్న పరిచయం
    if (!excerpt && node.type.name === "paragraph") {
      excerpt = node.textContent.trim();
    }
  });

  const text = doc.textContent.trim();
  const wordCount = text ? text.split(/\s+/).length : 0;

  return {
    excerpt: shorten(excerpt, EXCERPT_MAX),
    coverImageId: imageIds[0] ?? null,
    imageIds: [...new Set(imageIds)],
    wordCount,
    readingMinutes: Math.max(1, Math.ceil(wordCount / WORDS_PER_MINUTE)),
  };
}

/** ఇంకా upload అవుతున్నవి / fail అయినవి: ఇవి ఉంటే save ఆగాలి */
export function imageState(doc: PMNode): ImageState {
  const state = { pending: 0, failed: 0 };
  doc.descendants((node) => {
    if (node.type.name !== IMAGE_NODE || node.attrs.imageId) return;
    if (node.attrs.status === "error") state.failed++;
    else state.pending++;
  });
  return state;
}

function shorten(text: string, max: number) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 0 ? cut.lastIndexOf(" ") : max)}…`;
}

/**
 * URL slug: "My First Post!" → "my-first-post-ab12cd".
 * చివర postId ముక్క: ఒకే title తో రెండు posts ఉన్నా links వేరు.
 */
export function makeSlug(title: string, postId: string) {
  const base = title
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}]+/gu, "-")
    .replace(/[^a-z0-9-]/g, "") // తెలుగు అక్షరాలు URL లో పెద్దగా అవుతాయి: English మాత్రమే
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60)
    .replace(/-$/, "");
  const suffix = postId.slice(0, 6).toLowerCase();
  return base ? `${base}-${suffix}` : `post-${suffix}`;
}

// ---------- Tags ----------

export const MAX_TAGS = 5;
const TAG_MAX_LENGTH = 30;

/** "Personal Finance, RBI " → "personal-finance" (lowercase, a-z 0-9 -) */
export function toTag(raw: string) {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^#/, "")
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, TAG_MAX_LENGTH);
}

/**
 * Category: tag లాగే writer రాస్తాడు ("Farming " → "farming"), ఒక post కి ఒక్కటే.
 * 2 అక్షరాల కంటే తక్కువ అయితే category లేదు (null).
 */
export function toCategory(raw: string | null | undefined) {
  const name = toTag(raw ?? "");
  return name.length >= 2 ? name : null;
}

/** "farming" → "Farming", "home-garden" → "Home garden" (dropdown లో చూపించడానికి) */
export function categoryLabel(name: string) {
  const text = name.replace(/-/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** URL ?cat=farming,devotional ↔ list */
export function readCategories(value: string | null) {
  return [...new Set((value ?? "").split(",").map((c) => c.trim()).filter((c) => /^[a-z0-9-]{2,30}$/.test(c)))].sort();
}

/** Duplicates, చిన్నవి తీసేసి గరిష్టంగా 5 */
export function normalizeTags(raw: string[]) {
  return [...new Set(raw.map(toTag).filter((t) => t.length >= 2))].slice(0, MAX_TAGS);
}
