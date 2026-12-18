import { create } from "zustand";
import { getWriters, listLatestPosts, type FeedCursor, type Post, type Writer } from "@/features/posts/posts";

// Home feed state component బయట: post చదివి Back నొక్కితే ఇప్పటికే load అయిన posts
// మళ్ళీ download కావు (Firestore reads ఆదా), ScrollRestoration అదే చోటికి తీసుకెళ్తుంది.

export const FEED_PAGE_SIZE = 12;

type FeedStatus = "idle" | "loading" | "ready" | "error" | "building";

/** ఏ feed: tag (null = అన్నీ) + categories ([] = అన్నీ) */
export type FeedQuery = { tag: string | null; categories: string[] };
export const feedKey = (q: FeedQuery) => `${q.tag ?? ""}|${q.categories.join(",")}`;

type FeedState = {
  /** ఇప్పుడు load అయిన feed (feedKey) */
  key: string;
  query: FeedQuery;
  posts: Post[];
  writers: Map<string, Writer>;
  cursor: FeedCursor | null;
  hasMore: boolean;
  status: FeedStatus;
  loadingMore: boolean;
  /** మొదటి page. అదే feed ఇప్పటికే ఉంటే ఏమీ చేయదు */
  open: (query: FeedQuery) => void;
  loadMore: () => Promise<void>;
  retry: () => void;
};

export const useFeedStore = create<FeedState>()((set, get) => {
  /** ఒక page: posts + వాటి writers. Active కాని writers posts తీసేయడం */
  async function fetchPage(query: FeedQuery, after: FeedCursor | null) {
    const page = await listLatestPosts({ pageSize: FEED_PAGE_SIZE, after, ...query });
    const writers = await getWriters(page.posts.map((p) => p.ownerUid));
    const posts = page.posts.filter((p) => writers.has(p.ownerUid));
    if (import.meta.env.DEV && posts.length < page.posts.length) {
      console.debug("[feed] hidden (writer not active / no handle)", page.posts.length - posts.length);
    }
    return { ...page, writers, posts };
  }

  async function loadFirst(query: FeedQuery) {
    const key = feedKey(query);
    if (import.meta.env.DEV) console.debug("[feed] load first page", query);
    set({ key, query, posts: [], writers: new Map(), cursor: null, hasMore: false, status: "loading" });
    try {
      const page = await fetchPage(query, null);
      if (get().key !== key) return; // ఈలోపు వేరే feed ఎంచుకున్నారు
      set({ ...page, status: "ready" });
    } catch (e) {
      console.error("feed failed", e);
      // Index deploy తర్వాత కొన్ని నిమిషాలు "currently building": వేరే message
      const building = e instanceof Error && /currently building/i.test(e.message);
      if (get().key === key) set({ status: building ? "building" : "error" });
    }
  }

  return {
    key: "",
    query: { tag: null, categories: [] },
    posts: [],
    writers: new Map(),
    cursor: null,
    hasMore: false,
    status: "idle",
    loadingMore: false,

    open(query) {
      const state = get();
      if (state.key === feedKey(query) && (state.status === "ready" || state.status === "loading")) return;
      void loadFirst(query);
    },

    async loadMore() {
      const { key, query, cursor, hasMore, loadingMore, status } = get();
      // రెండుసార్లు నొక్కినా / scroll trigger రెండుసార్లు వచ్చినా ఒకటే request
      if (!hasMore || loadingMore || status !== "ready" || !cursor) return;
      set({ loadingMore: true });
      try {
        const page = await fetchPage(query, cursor);
        if (get().key !== key) return;
        set((state) => {
          const seen = new Set(state.posts.map((p) => p.id));
          return {
            posts: [...state.posts, ...page.posts.filter((p) => !seen.has(p.id))],
            writers: new Map([...state.writers, ...page.writers]),
            cursor: page.cursor,
            hasMore: page.hasMore,
            loadingMore: false,
          };
        });
      } catch (e) {
        console.error("feed load more failed", e);
        set({ loadingMore: false });
        throw e;
      }
    },

    retry() {
      void loadFirst(get().query);
    },
  };
});
