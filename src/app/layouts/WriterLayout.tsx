import { Link, Outlet, useParams } from "react-router";
import { toHandle } from "@/features/writers/handle";
import NotFoundPage from "@/pages/NotFoundPage";

// Writer page పూర్తిగా ఆ writer దే: WeAtBlog header లేదు
export default function WriterLayout() {
  const handle = toHandle(useParams().handle);

  if (!handle) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <NotFoundPage />
      </main>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-line bg-surface px-4 py-6">
        <div className="mx-auto max-w-3xl">
          <Link to={`/@${handle}`} className="text-2xl font-bold text-brand">
            @{handle}
          </Link>
          <p className="mt-1 text-sm text-muted">Writer bio ఇక్కడ వస్తుంది</p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
        <Outlet />
      </main>

      <footer className="py-6 text-center text-xs text-muted">
        Made with{" "}
        <Link to="/" className="underline">
          WeAtBlog
        </Link>
      </footer>
    </div>
  );
}
