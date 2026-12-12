import { Link } from "react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { pageItems } from "./postFilters";

type PaginationProps = {
  page: number;
  pageCount: number;
  /** ఆ page కి link (filters అలాగే ఉండాలి) */
  hrefFor: (page: number) => string;
};

// Writer page: అన్ని posts browser లో ఉన్నాయి కాబట్టి page numbers (?page=2)
export function Pagination({ page, pageCount, hrefFor }: PaginationProps) {
  if (pageCount <= 1) return null;
  const linkClass =
    "inline-flex min-w-9 items-center justify-center rounded-lg border border-line px-3 py-1.5 text-sm hover:border-brand hover:text-brand";

  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center justify-center gap-1">
      {page > 1 && (
        <Link to={hrefFor(page - 1)} className={linkClass} aria-label="Previous page">
          <ChevronLeft className="size-4" aria-hidden="true" />
        </Link>
      )}
      {pageItems(page, pageCount).map((item, i) =>
        item === "gap" ? (
          <span key={`gap${i}`} className="px-1 text-muted">
            …
          </span>
        ) : (
          <Link
            key={item}
            to={hrefFor(item)}
            aria-current={item === page ? "page" : undefined}
            className={`${linkClass} aria-[current=page]:border-brand aria-[current=page]:bg-brand aria-[current=page]:text-on-brand`}
          >
            {item}
          </Link>
        ),
      )}
      {page < pageCount && (
        <Link to={hrefFor(page + 1)} className={linkClass} aria-label="Next page">
          <ChevronRight className="size-4" aria-hidden="true" />
        </Link>
      )}
    </nav>
  );
}
