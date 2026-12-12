import { useEffect, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import type { PostFormat } from "@/features/posts/posts";
import type { PostFilters, PostSort, PostType } from "./postFilters";

type WriterFiltersProps = {
  filters: PostFilters;
  facets: {
    years: [number, number][];
    tags: [string, number][];
    types: Map<PostFormat, number>;
  };
  /** మార్పు: page ఎప్పుడూ 1 కి. replace: search typing లో history నిండకూడదు */
  onChange: (next: Partial<PostFilters>, options?: { replace?: boolean }) => void;
  onClear: () => void;
  active: boolean;
};

const chip =
  "cursor-pointer rounded-full border border-line px-3 py-1 text-sm text-muted hover:border-brand hover:text-ink aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand";

// /@handle: search, year, type, tag, sort. Mobile లో "Filters" వెనుక
export function WriterFilters({ filters, facets, onChange, onClear, active }: WriterFiltersProps) {
  const [open, setOpen] = useState(active);
  const [q, setQ] = useState(filters.q);

  // Back / Clear తో URL మారితే input కూడా (render లోనే: effect అక్కర్లేదు)
  const [urlQ, setUrlQ] = useState(filters.q);
  if (urlQ !== filters.q) {
    setUrlQ(filters.q);
    setQ(filters.q);
  }

  // Type చేస్తున్నప్పుడు ప్రతి అక్షరానికి కాదు: 300ms ఆగి URL లోకి
  useEffect(() => {
    if (q === filters.q) return;
    const timer = setTimeout(() => onChange({ q }, { replace: true }), 300);
    return () => clearTimeout(timer);
  }, [q, filters.q, onChange]);

  const showTypes = facets.types.size > 1;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <label className="relative flex-1">
          <span className="sr-only">Search stories</span>
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search stories"
            className="w-full rounded-lg border border-line bg-surface py-2 ps-9 pe-3 text-sm text-ink focus:border-brand focus:outline-none"
          />
        </label>
        <select
          value={filters.sort}
          onChange={(e) => onChange({ sort: e.target.value as PostSort })}
          aria-label="Sort"
          className="rounded-lg border border-line bg-surface px-2 text-sm text-ink"
        >
          <option value="newest">Newest</option>
          <option value="oldest">Oldest</option>
        </select>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-line px-3 text-sm text-muted hover:text-ink sm:hidden"
        >
          <SlidersHorizontal className="size-4" aria-hidden="true" />
          Filters
        </button>
      </div>

      <div className={`${open ? "flex" : "hidden"} flex-col gap-3 sm:flex`}>
        {facets.years.length > 1 && (
          <ChipRow label="Year">
            {facets.years.map(([year, count]) => (
              <button
                key={year}
                type="button"
                aria-pressed={filters.year === year}
                onClick={() => onChange({ year: filters.year === year ? null : year })}
                className={chip}
              >
                {year} <span className="opacity-70">({count})</span>
              </button>
            ))}
          </ChipRow>
        )}

        {showTypes && (
          <ChipRow label="Type">
            {(
              [
                ["all", "All"],
                ["rich", "Articles"],
                ["html", "Code"],
              ] as [PostType, string][]
            ).map(([type, text]) => (
              <button
                key={type}
                type="button"
                aria-pressed={filters.type === type}
                onClick={() => onChange({ type })}
                className={chip}
              >
                {text}
                {type !== "all" && <span className="opacity-70"> ({facets.types.get(type) ?? 0})</span>}
              </button>
            ))}
          </ChipRow>
        )}

        {facets.tags.length > 0 && (
          <ChipRow label="Topics">
            {facets.tags.slice(0, 20).map(([tag, count]) => (
              <button
                key={tag}
                type="button"
                aria-pressed={filters.tag === tag}
                onClick={() => onChange({ tag: filters.tag === tag ? null : tag })}
                className={chip}
              >
                #{tag} <span className="opacity-70">({count})</span>
              </button>
            ))}
          </ChipRow>
        )}
      </div>

      {active && (
        <button
          type="button"
          onClick={onClear}
          className="inline-flex w-fit cursor-pointer items-center gap-1 text-sm text-brand hover:underline"
        >
          <X className="size-3.5" aria-hidden="true" />
          Clear filters
        </button>
      )}
    </div>
  );
}

function ChipRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2">
      <span className="w-14 text-xs font-semibold text-muted uppercase">{label}</span>
      {children}
    </div>
  );
}
