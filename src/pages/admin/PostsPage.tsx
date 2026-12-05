import { Plus } from "lucide-react";
import { Button } from "@/shared/ui/fields/Button";

export default function PostsPage() {
  return (
    <section className="flex flex-col gap-4 px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Posts</h1>
        {/* TODO: new post editor route సిద్ధమయ్యాక onClick లో navigate చేయాలి */}
        <Button icon={Plus} size={"sm"} variant={"primary"}>
          Add post
        </Button>
      </div>
    </section>
  );
}
