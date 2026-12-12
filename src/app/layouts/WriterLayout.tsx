import { Link, Outlet, ScrollRestoration, useParams } from "react-router";
import { toHandle } from "@/features/writers/handle";
import NotFoundPage from "@/pages/NotFoundPage";
import { SiteHeader } from "./SiteHeader";

// Writer page: పైన WeAtBlog header (అన్ని pages కి ఒకటే), కింద ఆ writer header
export default function WriterLayout() {
  const handle = toHandle(useParams().handle);

  if (!handle) {
    return (
      <div className="min-h-dvh">
        <SiteHeader />
        <main className="mx-auto max-w-3xl px-4 py-10">
          <NotFoundPage />
        </main>
      </div>
    );
  }

  return (
    // @container: code posts full-width కి 100cqw (scrollbar లేని నిజమైన వెడల్పు) ఇక్కడి నుంచి
    <div className="@container flex min-h-dvh flex-col">
      <SiteHeader />
      <header className="border-b border-line bg-surface px-4 py-6">
        <div className="mx-auto max-w-3xl">
          <Link to={`/@${handle}`} className="text-2xl font-bold text-brand">
            @{handle}
          </Link>
          <p className="mt-1 text-sm text-muted">Writer bio goes here.</p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
        <Outlet />
      </main>
      {/* Back నొక్కితే అదే scroll position (feed, writer page lists) */}
      <ScrollRestoration />

      <footer className="py-6 text-center text-xs text-muted">
        Made with{" "}
        <Link to="/" className="underline">
          WeAtBlog
        </Link>
        {" · "}
        <Link to="/story" className="underline">
          WeAtBlog Story
        </Link>
      </footer>
    </div>
  );
}
