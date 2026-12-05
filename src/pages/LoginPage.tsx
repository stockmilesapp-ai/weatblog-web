export default function LoginPage() {
  return (
    <section className="py-10 text-center">
      <h1 className="text-3xl font-bold">Login</h1>
      <p className="mt-2 text-muted">Writers, admins కోసం మాత్రమే.</p>

      {/* తర్వాత step: Google login */}
      <button
        disabled
        className="mt-8 rounded-xl bg-brand px-6 py-3 font-medium text-page opacity-60"
      >
        Continue with Google
      </button>
    </section>
  );
}
