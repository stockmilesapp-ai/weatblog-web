import { useEffect, useState } from "react";
import { Hourglass, Link2, PartyPopper } from "lucide-react";
import { useAuthStore } from "@/app/store/useAuthStore";
import { claimHandle, getAccount } from "@/features/account/account";
import type { Account } from "@/features/auth/auth";
import { suggestHandle } from "@/features/writers/handle";
import { ShareLink } from "@/features/writers/ShareLink";
import { AlertMsg } from "@/shared/ui/fields/AlertMsg";
import { Spinner } from "@/shared/ui/Spinner";

type Loaded = { uid: string; account: Account | null; error?: boolean };

export default function DashboardPage() {
  const user = useAuthStore((state) => state.user);
  const uid = user?.uid;
  const firstName = user?.name?.split(" ")[0];
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  // Handle Firestore (users/{uid}.handle) నుంచి: refresh చేసినా అదే
  useEffect(() => {
    if (!uid) return;
    let active = true;
    getAccount(uid).then(
      (account) => active && setLoaded({ uid, account }),
      (e: unknown) => {
        console.error("getAccount failed", e);
        if (active) setLoaded({ uid, account: null, error: true });
      },
    );
    return () => {
      active = false;
    };
  }, [uid]);

  const current = loaded?.uid === uid ? loaded : null;
  if (!uid || !current) return <Spinner />;

  const account = current.account;
  const handle = account?.handle ?? null;

  async function saveHandle(next: string) {
    await claimHandle(uid!, next);
    setLoaded((prev) => (prev?.account ? { ...prev, account: { ...prev.account, handle: next } } : prev));
  }

  return (
    <section className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>

      {current.error ? (
        <AlertMsg kind="error">Couldn't load your account. Please refresh.</AlertMsg>
      ) : account?.status !== "active" ? (
        // Rules: approve అయిన writers మాత్రమే link తీసుకోగలరు
        <AlertMsg kind="info" icon={Hourglass} title={firstName ? `Welcome, ${firstName}!` : "Welcome!"}>
          Your account is waiting for approval. Once approved, you can choose your page link here.
        </AlertMsg>
      ) : handle ? (
        <AlertMsg kind="success" icon={PartyPopper} title={firstName ? `Welcome, ${firstName}!` : "Welcome!"}>
          <p>Your page is ready. Share this link so readers can find your posts:</p>
          <div className="mt-2">
            <ShareLink key={handle} handle={handle} onSave={saveHandle} />
          </div>
        </AlertMsg>
      ) : (
        <AlertMsg kind="warning" icon={Link2} title="Choose your page link">
          <p>
            Readers find your posts at this link. Until you claim it, your published posts don't show on
            the home page.
          </p>
          <div className="mt-2">
            <ShareLink handle={suggestHandle(user?.email ?? user?.name)} saved={false} onSave={saveHandle} />
          </div>
        </AlertMsg>
      )}

      <p className="text-muted">A summary of your drafts and published posts will appear here.</p>
    </section>
  );
}
