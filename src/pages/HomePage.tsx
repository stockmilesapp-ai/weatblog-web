import { Link } from "react-router";

export default function HomePage() {
  return (
    <section className="py-10 text-center">
      <h1 className="text-4xl font-bold">Welcome to WeAtBlog</h1>
      <p className="mt-3 text-muted">
        మనసులో ఉన్నది రాయండి. Writers ని వెతికి వాళ్ళ రచనలు చదవండి.
      </p>

      {/* తర్వాత: writers పేరు/handle తో autocomplete search */}
      <input
        type="search"
        disabled
        placeholder="Search writers (coming soon)"
        className="mt-8 w-full max-w-md rounded-xl border border-line bg-surface px-4 py-3 text-ink"
      />

      <p className="mt-6 text-sm text-muted">
        ఉదాహరణ:{" "}
        <Link to="/@hemitha" className="text-brand underline">
          @hemitha
        </Link>
      </p>
    </section>
  );
}
