import { Plus } from "lucide-react";
import { Link } from "react-router";
import { buttonClasses, buttonIconSize } from "@/shared/ui/fields/buttonClasses";

export default function PostsPage() {
  return (
    <section className="flex flex-col gap-4 px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Posts</h1>
        {/* వేరే page కి వెళ్తుంది కాబట్టి <Link>, button లా కనిపించడానికి buttonClasses.
            <Link> లోపల <Button> పెట్టకూడదు: link లోపల button invalid HTML */}
        <Link to="new" className={buttonClasses({ size: "sm" })}>
          <Plus className={buttonIconSize.sm} aria-hidden="true" />
          Add post
        </Link>
      </div>
    </section>
  );
}
