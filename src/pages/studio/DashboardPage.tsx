import { useState } from "react";
import { PartyPopper } from "lucide-react";
import { useAuthStore } from "@/app/store/useAuthStore";
import { suggestHandle } from "@/features/writers/handle";
import { ShareLink } from "@/features/writers/ShareLink";
import { AlertMsg } from "@/shared/ui/fields/AlertMsg";

export default function DashboardPage() {
  const user = useAuthStore((state) => state.user);
  const firstName = user?.name?.split(" ")[0];

  // TODO: Firestore users/{uid} లో handle save అయ్యాక అక్కడి నుంచి చదవాలి.
  // ఇప్పటికి email నుంచి సూచన మాత్రమే, refresh చేస్తే మార్పు పోతుంది
  const [handle, setHandle] = useState(() =>
    suggestHandle(user?.email ?? user?.name),
  );

  return (
    <section className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>

      <AlertMsg
        kind="success"
        icon={PartyPopper}
        title={firstName ? `Welcome, ${firstName}!` : "Welcome!"}
      >
        <p>Your page is ready. Share this link so readers can find your posts:</p>
        <div className="mt-2">
          <ShareLink handle={handle} onSave={setHandle} />
        </div>
      </AlertMsg>

      <p className="text-muted">
        A summary of your drafts and published posts will appear here.
      </p>
    </section>
  );
}
