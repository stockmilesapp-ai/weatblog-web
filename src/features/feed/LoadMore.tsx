import { useEffect, useRef, useState } from "react";
import { Button } from "@/shared/ui/fields/Button";

type LoadMoreProps = {
  hasMore: boolean;
  loading: boolean;
  onLoadMore: () => Promise<void>;
};

// Button + దగ్గరికి scroll చేయగానే తానే load (infinite scroll).
// Button ఎప్పుడూ ఉంటుంది: keyboard, screen reader వాళ్ళకీ, scroll trigger పనిచేయకపోయినా.
export function LoadMore({ hasMore, loading, onLoadMore }: LoadMoreProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const loadRef = useRef(onLoadMore);
  useEffect(() => {
    loadRef.current = onLoadMore;
  }, [onLoadMore]);

  function load() {
    setFailed(false);
    loadRef.current().catch(() => setFailed(true));
  }

  useEffect(() => {
    const el = ref.current;
    // loading అయిపోయాక మళ్ళీ observe: కొత్త posts తక్కువై button ఇంకా కనిపిస్తుంటే వెంటనే తర్వాతిది
    if (!el || !hasMore || failed || loading) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          loadRef.current().catch(() => setFailed(true));
        }
      },
      { rootMargin: "400px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, failed, loading]);

  if (!hasMore) {
    return <p className="py-6 text-center text-sm text-muted">You're all caught up.</p>;
  }

  return (
    <div ref={ref} className="flex flex-col items-center gap-2 py-6">
      {failed && <p className="text-sm text-danger">Couldn't load more stories.</p>}
      <Button variant="outline" onClick={load} loading={loading}>
        {failed ? "Try again" : "Load more stories"}
      </Button>
    </div>
  );
}
