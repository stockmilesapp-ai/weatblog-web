import { createBrowserRouter } from "react-router";
import StudioLayout from "@/app/layouts/StudioLayout";
import PublicLayout from "@/app/layouts/PublicLayout";
import WriterLayout from "@/app/layouts/WriterLayout";
import HomePage from "@/pages/HomePage";
import NotFoundPage from "@/pages/NotFoundPage";
import WriterHomePage from "@/pages/writer/WriterHomePage";
import WriterPostPage from "@/pages/writer/WriterPostPage";

// Studio pages చదివేవాళ్ళకి download కాకూడదు: అవసరమైనప్పుడే load
const studio = {
  dashboard: () => import("@/pages/studio/DashboardPage").then((m) => m.default),
  posts: () => import("@/pages/studio/PostsPage").then((m) => m.default),
  newPost: () => import("@/pages/studio/NewPostPage").then((m) => m.default),
};

export const router = createBrowserRouter([
  // WeAtBlog site: header తో
  {
    Component: PublicLayout,
    children: [{ index: true, Component: HomePage }],
  },

  // Writer studio: login కాకపోతే StudioLayout Google login card చూపిస్తుంది
  {
    path: "studio",
    Component: StudioLayout,
    children: [
      { index: true, lazy: { Component: studio.dashboard } },
      // posts కి Component లేదు: URL ని group చేయడానికి మాత్రమే.
      // పిల్లలు ఒకరి లోపల ఒకరు కాదు, పక్కపక్కన pages (parent లో <Outlet /> అవసరం లేదు)
      {
        path: "posts",
        children: [
          { index: true, lazy: { Component: studio.posts } }, // /studio/posts
          { path: "new", lazy: { Component: studio.newPost } }, // /studio/posts/new
        ],
      },
    ],
  },

  // Writer సొంత blog: /@hemitha , /@hemitha/my-first-post
  // React Router లో "/@:handle" లాంటి సగం param కుదరదు, అందుకే ":handle"
  // తీసుకుని "@" తో మొదలవుతుందో లేదో WriterLayout check చేస్తుంది.
  {
    path: ":handle",
    Component: WriterLayout,
    children: [
      { index: true, Component: WriterHomePage },
      { path: ":slug", Component: WriterPostPage },
    ],
  },

  { path: "*", Component: NotFoundPage },
]);
