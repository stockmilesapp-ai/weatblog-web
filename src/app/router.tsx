import { createBrowserRouter } from "react-router";
import AdminLayout from "@/app/layouts/AdminLayout";
import PublicLayout from "@/app/layouts/PublicLayout";
import WriterLayout from "@/app/layouts/WriterLayout";
import HomePage from "@/pages/HomePage";
import LoginPage from "@/pages/LoginPage";
import NotFoundPage from "@/pages/NotFoundPage";
import WriterHomePage from "@/pages/writer/WriterHomePage";
import WriterPostPage from "@/pages/writer/WriterPostPage";

// Admin pages చదివేవాళ్ళకి download కాకూడదు: అవసరమైనప్పుడే load
const admin = {
  dashboard: () => import("@/pages/admin/DashboardPage").then((m) => m.default),
  posts: () => import("@/pages/admin/PostsPage").then((m) => m.default),
  settings: () => import("@/pages/admin/SettingsPage").then((m) => m.default),
  access: () => import("@/pages/admin/AccessPage").then((m) => m.default),
};

export const router = createBrowserRouter([
  // WeAtBlog site: header తో
  {
    Component: PublicLayout,
    children: [
      { index: true, Component: HomePage },
      { path: "login", Component: LoginPage },
    ],
  },

  // Admin portal (auth guard తర్వాత step లో)
  {
    path: "admin",
    Component: AdminLayout,
    children: [
      { index: true, lazy: { Component: admin.dashboard } },
      { path: "posts", lazy: { Component: admin.posts } },
      { path: "settings", lazy: { Component: admin.settings } },
      { path: "access", lazy: { Component: admin.access } },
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
