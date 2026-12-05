import { Link, useParams } from "react-router";
import { toHandle } from "@/features/writers/handle";

export default function WriterPostPage() {
  const params = useParams();
  const handle = toHandle(params.handle);

  return (
    <article>
      <Link to={`/@${handle}`} className="text-sm text-brand underline">
        ← All posts
      </Link>
      <h1 className="mt-4 text-3xl font-bold">{params.slug}</h1>
      <p className="mt-2 text-muted">ఇక్కడ post content వస్తుంది.</p>
    </article>
  );
}
