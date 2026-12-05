import {
  BookOpen,
  KeyRound,
  Loader2,
  PenLine,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

type GoogleLoginCardProps = {
  // Firebase Google sign-in ఇక్కడ కాదు: useAuthStore నుండి pass చేయాలి
  onSignIn?: () => void;
  loading?: boolean;
  error?: string | null;
};

const features: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: PenLine,
    title: "Write in your own words",
    text: "Stories, ideas, experiences. Write what's on your mind and publish it with one click.",
  },
  {
    icon: BookOpen,
    title: "A page of your own",
    text: "Every writer gets a page with their own @handle, so readers can find you and read all your posts in one place.",
  },
  {
    icon: KeyRound,
    title: "No new password",
    text: "Sign in with your Google account. No password to remember, nothing to reset.",
  },
];

export function GoogleLoginCard({ onSignIn, loading = false, error }: GoogleLoginCardProps) {
  return (
    <main className="flex w-full flex-1 items-center justify-center bg-page px-4 py-10 md:py-16">
      <div className="grid w-full max-w-5xl items-center gap-10 md:grid-cols-[1.2fr_1fr] md:gap-16">
        {/* ఎడమ వైపు: WeAtBlog writer portal గురించి */}
        <section className="text-left">
          <p className="text-sm font-semibold uppercase tracking-wider text-brand">
            WeAtBlog Writer Portal
          </p>
          <h1 className="mt-3 text-3xl font-bold leading-tight text-ink md:text-4xl">
            A home for your writing.
          </h1>
          <p className="mt-4 max-w-prose text-base leading-relaxed text-muted">
            WeAtBlog is where writers share their thoughts and readers discover them. Sign in
            to write and edit your posts and manage your page.
          </p>

          <ul className="mt-8 space-y-5">
            {features.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface text-brand shadow-sm ring-1 ring-line">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-semibold text-ink">{title}</h2>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* కుడి వైపు: login card. Mobile లో button కిందకి పోకుండా ముందు చూపించాలి */}
        <section
          aria-labelledby="login-title"
          className="order-first rounded-2xl border border-line bg-surface p-6 text-left shadow-sm md:order-none md:p-8"
        >
          <h2 id="login-title" className="text-2xl font-semibold text-ink">
            Welcome
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            First time here or coming back, it's one step: continue with your Google account.
          </p>

          <GoogleButton onClick={onSignIn} loading={loading} />

          {error && (
            <p role="alert" className="mt-4 rounded-lg border border-line bg-page px-3 py-2 text-sm text-brand">
              {error}
            </p>
          )}

          <div className="mt-6 flex gap-3 border-t border-line pt-6">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden="true" />
            <p className="text-xs leading-relaxed text-muted">
              We only receive your name, email and profile photo from Google. We never see your
              Google password, and nothing is posted in your name without your permission.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}

// Google sign-in button guidelines ప్రకారం: white (light) / #131314 (dark) background,
// 4 రంగుల "G" logo, "Continue with Google". Dark themes లో light-dark() తో తనంతట తానే మారుతుంది.
function GoogleButton({ onClick, loading }: { onClick?: () => void; loading: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      aria-busy={loading}
      className="mt-6 flex h-11 w-full cursor-pointer items-center justify-center gap-3 rounded-full border border-[light-dark(#747775,#8e918f)] bg-[light-dark(#ffffff,#131314)] px-4 text-sm font-medium text-[light-dark(#1f1f1f,#e3e3e3)] transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-wait disabled:opacity-70 disabled:hover:shadow-none"
    >
      {loading ? (
        <Loader2 className="size-5 animate-spin" aria-hidden="true" />
      ) : (
        <GoogleLogo />
      )}
      <span>{loading ? "Signing in…" : "Continue with Google"}</span>
    </button>
  );
}

function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}
