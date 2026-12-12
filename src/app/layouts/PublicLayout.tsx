import { Outlet, ScrollRestoration } from "react-router";
import { Header } from "@/shared/ui/fields/Header";

export default function PublicLayout() {
  return (
    <div className="min-h-dvh">
      <Header />
      <main className="mx-auto max-w-3xl px-4 py-10">
        <Outlet />
      </main>
      {/* Back నొక్కితే అదే scroll position (feed, writer page lists) */}
      <ScrollRestoration />
    </div>
  );
}
