import { Link, Outlet, ScrollRestoration, useParams } from "react-router";
import { toHandle } from "@/features/writers/handle";
import NotFoundPage from "@/pages/NotFoundPage";
import { SiteHeader } from "./SiteHeader";

// Writer page: WeAtBlog header లోనే @handle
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
      {/* @handle header లోనే: వేరే writer band వద్దు (ఆ స్థలం వృథా). Bio తర్వాత writer profile తో */}
      <SiteHeader handle={handle} />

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
          Story
        </Link>
        {" · "}
        <Link to="/privacy" className="underline">
          Privacy
        </Link>
      </footer>
    </div>
  );
}
