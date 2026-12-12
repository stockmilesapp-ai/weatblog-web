import { NavLink } from "react-router";
import { Header } from "@/shared/ui/fields/Header";

// Reader pages అన్నింటికీ ఒకే WeAtBlog header: home, story, writer pages, posts
export function SiteHeader() {
  return (
    <Header>
      <NavLink
        to="/story"
        className={({ isActive }) =>
          `text-sm font-medium hover:text-brand ${isActive ? "text-brand" : "text-ink"}`
        }
      >
        WeAtBlog Story
      </NavLink>
    </Header>
  );
}
