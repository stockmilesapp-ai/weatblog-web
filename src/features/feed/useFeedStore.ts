import { create } from "zustand";
import { getWriters, listLatestPosts, type FeedCursor, type Post, type Writer } from "@/features/posts/posts";

// Home feed state component బయట: post చదివి Back నొక్కితే ఇప్పటికే load అయిన posts
// మళ్ళీ download కావు (Firestore reads ఆదా), ScrollRestoration అదే చోటికి తీసుకెళ్తుంది.

export const FEED_PAGE_SIZE = 12;

type FeedStatus = "idle" | "loading" | "ready" | "error" | "building";

type FeedState = {
  /** ఏ tag feed (null = అన్నీ) */
  tag: string | null;
  posts: Post[];
  writers: Map<string, Writer>;
  cursor: FeedCursor | null;
  hasMore: boolean;
  status: FeedStatus;
  loadingMore: boolean;
  /** మొదటి page. అదే tag ఇప్పటికే ఉంటే ఏమీ చేయదు */
  open: (tag: string | null) => void;
  loadMore: () => Promise<void>;
  retry: () => void;
};

export const useFeedStore = create<FeedState>()((set, get) => {
  /** ఒక page: posts + వాటి writers. Active కాని writers posts తీసేయడం */
  async function fetchPage(tag: string | null, after: FeedCursor | null) {
    const page = await listLatestPosts({ pageSize: FEED_PAGE_SIZE, after, tag });
    const writers = await getWriters(page.posts.map((p) => p.ownerUid));
    const posts = page.posts.filter((p) => writers.has(p.ownerUid));
    if (import.meta.env.DEV && posts.length < page.posts.length) {
      console.debug("[feed] hidden (writer not active / no handle)", page.posts.length - posts.length);
    }
    return { ...page, writers, posts };
  }

  async function loadFirst(tag: string | null) {
    if (import.meta.env.DEV) console.debug("[feed] load first page", { tag });
    set({ tag, posts: [], writers: new Map(), cursor: null, hasMore: false, status: "loading" });
    try {
      const page = await fetchPage(tag, null);
      if (get().tag !== tag) return; // ఈలోపు వేరే tag ఎంచుకున్నారు
      set({ ...page, status: "ready" });
    } catch (e) {
      console.error("feed failed", e);
      // Index deploy తర్వాత కొన్ని నిమిషాలు "currently building": వేరే message
      const building = e instanceof Error && /currently building/i.test(e.message);
      if (get().tag === tag) set({ status: building ? "building" : "error" });
    }
  }

  return {
    tag: null,
    posts: [],
    writers: new Map(),
    cursor: null,
    hasMore: false,
    status: "idle",
    loadingMore: false,

    open(tag) {
      const state = get();
      if (state.tag === tag && (state.status === "ready" || state.status === "loading")) return;
      void loadFirst(tag);
    },

    async loadMore() {
      const { tag, cursor, hasMore, loadingMore, status } = get();
      // రెండుసార్లు నొక్కినా / scroll trigger రెండుసార్లు వచ్చినా ఒకటే request
      if (!hasMore || loadingMore || status !== "ready" || !cursor) return;
      set({ loadingMore: true });
      try {
        const page = await fetchPage(tag, cursor);
        if (get().tag !== tag) return;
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
      void loadFirst(get().tag);
    },
  };
});
