import { Link } from "react-router";

export default function NotFoundPage() {
  return (
    <section className="py-10 text-center">
      <h1 className="text-3xl font-bold">Page not found</h1>
      <p className="mt-2 text-muted">This page doesn't exist.</p>
      <Link to="/" className="mt-6 inline-block text-brand underline">
        WeAtBlog home
      </Link>
    </section>
  );
}
