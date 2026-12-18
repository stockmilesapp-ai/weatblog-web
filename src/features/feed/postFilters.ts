import type { Post, PostFormat } from "@/features/posts/posts";
import { readCategories } from "@/features/posts/postFields";

// Writer page (/@handle): అన్ని posts browser లో ఉన్నాయి. Filters, sort, pages అన్నీ ఇక్కడే,
// Firestore కి మళ్ళీ వెళ్ళకుండా. అన్నీ URL లో (?q=&year=&type=&tag=&cat=&sort=&page=):
// refresh చేసినా, link share చేసినా అదే view.

export const WRITER_PAGE_SIZE = 12;

export type PostSort = "newest" | "oldest";
export type PostType = "all" | PostFormat;

export type PostFilters = {
  q: string;
  year: number | null;
  type: PostType;
  tag: string | null;
  /** ఎంచుకున్న categories ([] = అన్నీ) */
  cats: string[];
  sort: PostSort;
  page: number;
};

export const NO_FILTERS: PostFilters = { q: "", year: null, type: "all", tag: null, cats: [], sort: "newest", page: 1 };

export function readFilters(params: URLSearchParams): PostFilters {
  const year = Number(params.get("year"));
  const page = Number(params.get("page"));
  const type = params.get("type");
  return {
    q: params.get("q") ?? "",
    year: Number.isInteger(year) && year > 2000 ? year : null,
    type: type === "rich" || type === "html" ? type : "all",
    tag: params.get("tag") || null,
    cats: readCategories(params.get("cat")),
    sort: params.get("sort") === "oldest" ? "oldest" : "newest",
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

/** Default విలువలు URL లో పెట్టం: /@hemitha?year=2026 లాగా శుభ్రంగా */
export function toSearch(f: PostFilters) {
  const params = new URLSearchParams();
  if (f.q.trim()) params.set("q", f.q.trim());
  if (f.year) params.set("year", String(f.year));
  if (f.type !== "all") params.set("type", f.type);
  if (f.tag) params.set("tag", f.tag);
  if (f.cats.length) params.set("cat", [...f.cats].sort().join(","));
  if (f.sort !== "newest") params.set("sort", f.sort);
  if (f.page > 1) params.set("page", String(f.page));
  const search = params.toString();
  return search ? `?${search}` : "";
}

export const hasFilters = (f: PostFilters) =>
  !!f.q.trim() || f.year !== null || f.type !== "all" || f.tag !== null || f.cats.length > 0;

export function applyFilters(posts: Post[], f: PostFilters) {
  const words = f.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const list = posts.filter((post) => {
    if (f.year && post.publishedAt?.getFullYear() !== f.year) return false;
    if (f.type !== "all" && post.format !== f.type) return false;
    if (f.tag && !post.tags.includes(f.tag)) return false;
    if (f.cats.length && !(post.category && f.cats.includes(post.category))) return false;
    if (words.length) {
      const text = `${post.title} ${post.excerpt} ${post.tags.join(" ")}`.toLowerCase();
      if (!words.every((w) => text.includes(w))) return false;
    }
    return true;
  });
  const time = (p: Post) => p.publishedAt?.getTime() ?? 0;
  return list.sort((a, b) => (f.sort === "oldest" ? time(a) - time(b) : time(b) - time(a)));
}

/** Filter chips పక్కన counts: 2026 (12), #finance (5) */
export function facets(posts: Post[]) {
  const years = new Map<number, number>();
  const tags = new Map<string, number>();
  const types = new Map<PostFormat, number>();
  const categories = new Map<string, number>();
  for (const post of posts) {
    if (post.category) categories.set(post.category, (categories.get(post.category) ?? 0) + 1);
    const year = post.publishedAt?.getFullYear();
    if (year) years.set(year, (years.get(year) ?? 0) + 1);
    post.tags.forEach((t) => tags.set(t, (tags.get(t) ?? 0) + 1));
    types.set(post.format, (types.get(post.format) ?? 0) + 1);
  }
  return {
    years: [...years].sort((a, b) => b[0] - a[0]),
    tags: [...tags].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
    types,
    categories: [...categories].sort((a, b) => a[0].localeCompare(b[0])),
  };
}

/** page పరిధి దాటితే చివరి page */
export function paginate<T>(list: T[], page: number, size = WRITER_PAGE_SIZE) {
  const pageCount = Math.max(1, Math.ceil(list.length / size));
  const current = Math.min(Math.max(1, page), pageCount);
  const start = (current - 1) * size;
  return { items: list.slice(start, start + size), page: current, pageCount, start };
}

/** 1 … 4 5 6 … 12: మొదటి, చివరి, ప్రస్తుతం చుట్టూ */
export function pageItems(page: number, pageCount: number): (number | "gap")[] {
  const keep = new Set([1, pageCount, page - 1, page, page + 1]);
  const items: (number | "gap")[] = [];
  for (let p = 1; p <= pageCount; p++) {
    if (keep.has(p)) items.push(p);
    else if (items.at(-1) !== "gap") items.push("gap");
  }
  return items;
}
