import { createBrowserRouter } from "react-router";
import AdminLayout from "@/app/layouts/AdminLayout";
import PublicLayout from "@/app/layouts/PublicLayout";
import WriterLayout from "@/app/layouts/WriterLayout";
import HomePage from "@/pages/HomePage";
import NotFoundPage from "@/pages/NotFoundPage";
import WriterHomePage from "@/pages/writer/WriterHomePage";
import WriterPostPage from "@/pages/writer/WriterPostPage";

// Admin pages చదివేవాళ్ళకి download కాకూడదు: అవసరమైనప్పుడే load
const admin = {
  dashboard: () => import("@/pages/admin/DashboardPage").then((m) => m.default),
  posts: () => import("@/pages/admin/PostsPage").then((m) => m.default),
  newPost: () => import("@/pages/admin/NewPostPage").then((m) => m.default),
};

export const router = createBrowserRouter([
  // WeAtBlog site: header తో
  {
    Component: PublicLayout,
    children: [{ index: true, Component: HomePage }],
  },

  // Admin portal: login కాకపోతే AdminLayout Google login card చూపిస్తుంది
  {
    path: "admin",
    Component: AdminLayout,
    children: [
      { index: true, lazy: { Component: admin.dashboard } },
      // posts కి Component లేదు: URL ని group చేయడానికి మాత్రమే.
      // పిల్లలు ఒకరి లోపల ఒకరు కాదు, పక్కపక్కన pages (parent లో <Outlet /> అవసరం లేదు)
      {
        path: "posts",
        children: [
          { index: true, lazy: { Component: admin.posts } }, // /admin/posts
          { path: "new", lazy: { Component: admin.newPost } }, // /admin/posts/new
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
