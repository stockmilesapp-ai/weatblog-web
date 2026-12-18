import { useState } from "react";
import { Link } from "react-router";
import { Loader2, PenLine } from "lucide-react";
import { useAuthStore } from "../store/useAuthStore";
import { requestWriterRole } from "@/features/account/account";

// Comment కోసం login అయిన reader /studio కి వస్తే: writer అవ్వాలంటే request (admin approve చేయాలి)
export function ReaderStudioCard() {
  const user = useAuthStore((state) => state.user);
  const patchUser = useAuthStore((state) => state.patchUser);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!user) return null;

  async function request() {
    setSending(true);
    setError(null);
    try {
      await requestWriterRole(user!.uid);
      patchUser({ role: "writer", status: "pending" });
    } catch (e) {
      console.error("requestWriterRole failed", e);
      setError("Couldn't send the request. Please try again.");
      setSending(false);
    }
  }

  const firstName = user.name?.split(" ")[0];

  return (
    <main className="flex w-full flex-1 items-center justify-center bg-page px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-sm md:p-8">
        <span className="flex size-10 items-center justify-center rounded-lg bg-page text-brand ring-1 ring-line">
          <PenLine className="size-5" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-2xl font-semibold text-ink">
          {firstName ? `Hi ${firstName}, want to write?` : "Want to write on WeAtBlog?"}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          You're signed in as a reader, so you can comment on posts. To write your own posts, send a
          request. Once it's approved, the Studio opens for you.
        </p>
        <button
          type="button"
          onClick={request}
          disabled={sending}
          className="mt-6 inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-brand px-4 text-sm font-semibold text-on-brand hover:opacity-90 disabled:cursor-wait disabled:opacity-70"
        >
          {sending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          Request to become a writer
        </button>
        {error && (
          <p role="alert" className="mt-3 text-sm text-brand">
            {error}
          </p>
        )}
        <Link to="/" className="mt-4 block text-center text-sm text-muted hover:text-ink">
          Back to stories
        </Link>
      </section>
    </main>
  );
}
