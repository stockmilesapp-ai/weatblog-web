import { Link, useParams } from "react-router";
import { toHandle } from "@/features/writers/handle";

export default function WriterHomePage() {
  const handle = toHandle(useParams().handle);

  return (
    <section>
      <h1 className="text-3xl font-bold">Welcome to @{handle}'s blog</h1>
      <p className="mt-2 text-muted">
        This writer's posts will appear here.
      </p>

      {/* తర్వాత Firestore నుండి */}
      <Link
        to="welcome"
        className="mt-6 block rounded-xl border border-line bg-surface p-5 hover:border-brand"
      >
        <h2 className="text-xl font-semibold">Sample post</h2>
        <p className="mt-1 text-sm text-muted">/@{handle}/welcome</p>
      </Link>
    </section>
  );
}
