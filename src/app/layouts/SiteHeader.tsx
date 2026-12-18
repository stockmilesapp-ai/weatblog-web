import { Link, NavLink } from "react-router";
import { Header } from "@/shared/ui/fields/Header";
import { SiteUserMenu } from "./SiteUserMenu";

// Reader pages అన్నింటికీ ఒకే WeAtBlog header: home, story, writer pages, posts
//   WeAt Blog  [Story]  /  @veera                     🎨 (photo: login అయితే)
// Story: logo పక్కన చిన్న pill (logo పేరులో భాగం అనిపించకూడదు: వేరే font, border)
// handle: writer pages లో మాత్రమే. పాత writer header band బదులు, sticky కాబట్టి చదువుతున్నప్పుడూ కనిపిస్తుంది
export function SiteHeader({ handle }: { handle?: string }) {
  return (
    <Header
      nav={
        <div className="ml-2 flex min-w-0 items-center gap-2 sm:ml-3 sm:gap-3">
          <NavLink
            to="/story"
            className={({ isActive }) =>
              `shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition-colors sm:text-sm ${
                isActive
                  ? "border-brand bg-brand text-on-brand"
                  : "border-line text-ink hover:border-brand hover:text-brand"
              }`
            }
          >
            Story
          </NavLink>
          {handle && (
            <>
              <span className="text-muted" aria-hidden="true">
                /
              </span>
              <Link
                to={`/@${handle}`}
                className="truncate font-bold text-brand hover:underline sm:text-lg"
              >
                @{handle}
              </Link>
            </>
          )}
        </div>
      }
    >
      <SiteUserMenu />
    </Header>
  );
}
