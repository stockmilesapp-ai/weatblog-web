import { Outlet } from "react-router";
import { Header } from "@/shared/ui/fields/Header";

export default function PublicLayout() {
  return (
    <div className="min-h-dvh">
      <Header />
      <main className="mx-auto max-w-3xl px-4 py-10">
        <Outlet />
      </main>
    </div>
  );
}
