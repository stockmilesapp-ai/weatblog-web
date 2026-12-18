import { createBrowserRouter, redirect } from "react-router";
import StudioLayout from "@/app/layouts/StudioLayout";
import PublicLayout from "@/app/layouts/PublicLayout";
import WriterLayout from "@/app/layouts/WriterLayout";
import StoryPage from "@/pages/StoryPage";
import PrivacyPage from "@/pages/PrivacyPage";
import HomePage from "@/pages/HomePage";
import NotFoundPage from "@/pages/NotFoundPage";

// Reader pages: sanitize + parser తో కలిపి విడి chunk
const writer = {
  home: () => import("@/pages/writer/WriterHomePage").then((m) => m.default),
  post: () => import("@/pages/writer/WriterPostPage").then((m) => m.default),
};

// Studio pages చదివేవాళ్ళకి download కాకూడదు: అవసరమైనప్పుడే load
const studio = {
  dashboard: () =>
    import("@/pages/studio/DashboardPage").then((m) => m.default),
  posts: () => import("@/pages/studio/PostsPage").then((m) => m.default),
  editPost: () => import("@/pages/studio/EditPostPage").then((m) => m.default),
  users: {
    dashboard: () =>
      import("@/pages/users/DashboardPage").then((m) => m.default),
  },
};

export const router = createBrowserRouter([
  // WeAtBlog site: header తో
  {
    Component: PublicLayout,
    children: [
      { index: true, Component: HomePage },
      { path: "story", Component: StoryPage },
      { path: "privacy", Component: PrivacyPage },
    ],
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
          // /studio/posts/new → కొత్త id తో edit page కి. Refresh చేసినా అదే draft
          {
            path: "new",
            loader: async ({ request }) => {
              const { newPostId } = await import("@/features/posts/posts");
              // ?format=html → Code mode
              const format = new URL(request.url).searchParams.get("format");
              const query = format === "html" ? "?format=html" : "";
              throw redirect(`/studio/posts/${newPostId()}/edit${query}`);
            },
          },
          { path: ":postId/edit", lazy: { Component: studio.editPost } },
        ],
      },
      {
        path: "users",
        children: [
          {
            index: true,
            // Loader: route బయట, lazy లోపల కాదు. Data fetch ఇక్కడ కాదు,
            // useUsersStore లో (fetchUsers) — login restore అయ్యేవరకు ఆగడం, platform_admin
            // కాని వాళ్ళని component render అవ్వకముందే /studio కి తిప్పి పంపడం ఇక్కడ పని
            loader: async () => {
              const { auth, isPlatformAdmin } = await import(
                "@/features/auth/auth"
              );
              await auth.authStateReady();

              const user = auth.currentUser;
              // Login కాకపోతే StudioLayout login card చూపిస్తుంది, ఇక్కడ redirect వద్దు
              if (!user) return null;

              const { getAccount } = await import(
                "@/features/account/account"
              );
              const account = await getAccount(user.uid);
              if (!isPlatformAdmin(account)) {
                throw redirect("/studio");
              }

              return null;
            },
            lazy: { Component: studio.users.dashboard },
          },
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
      { index: true, lazy: { Component: writer.home } },
      { path: ":slug", lazy: { Component: writer.post } },
    ],
  },

  { path: "*", Component: NotFoundPage },
]);
