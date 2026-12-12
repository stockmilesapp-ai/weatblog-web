import { useEffect } from "react";
import { Link } from "react-router";
import { Code2, PenLine, Sprout } from "lucide-react";

// The WeAtBlog Story (/story): WeAtBlog ఎందుకు కట్టాను. Platform గురించి, ఏ writer కీ కాదు.
// "About" అనే పేరు writer సొంత pages (/@handle/about) కోసం వదిలేశాం, కలగాపులగం కాకూడదు.
// Text మార్చాలంటే ఇక్కడే. Share preview: scripts/prerender-share.mjs (STATIC_PAGES)

const SECTIONS = [
  {
    icon: Sprout,
    title: "Farming",
    tag: "farming",
    text: "Everything I learn while preparing to farm 14 acres of black soil in Andhra Pradesh: soil testing, crops, water, costs and mistakes, one lesson at a time.",
  },
  {
    icon: Code2,
    title: "Technology",
    tag: "technology",
    text: "Web application development the way I do it at work, including how this blog platform itself was built, with React and Firebase.",
  },
] as const;

export default function StoryPage() {
  useEffect(() => {
    document.title = "The WeAtBlog Story";
  }, []);

  return (
    <article className="flex flex-col gap-10">
      <header className="flex flex-col gap-3">
        <p className="text-sm font-semibold tracking-wider text-brand uppercase">The WeAtBlog Story</p>
        <h1 className="text-3xl font-bold leading-tight sm:text-4xl">
          Learning in public, from code to crop
        </h1>
      </header>

      <section className="flex flex-col gap-4 text-lg leading-relaxed">
        <p>
          Hi, I'm Veera. I've spent years as a software engineer, building web apps for a living.
          Now I'm preparing to farm 14 acres of black soil back home in Andhra Pradesh, and I'm
          starting with zero farming knowledge.
        </p>
        <p>
          I built this blog to publish what I learn along the way, one lesson at a time. If you're
          a farmer, a gardener, or just curious, I hope learning in public helps you too.
        </p>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">What I write about</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {SECTIONS.map(({ icon: Icon, title, tag, text }) => (
            <Link
              key={tag}
              to={`/?tag=${tag}`}
              className="group flex flex-col gap-2 rounded-xl border border-line bg-surface p-5 transition-colors hover:border-brand"
            >
              <span className="flex items-center gap-2 font-semibold">
                <Icon className="size-5 text-brand" aria-hidden="true" />
                {title}
              </span>
              <span className="text-muted">{text}</span>
              <span className="mt-auto text-sm text-brand group-hover:underline">
                Read {title.toLowerCase()} stories →
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">A blog for my daughter too</h2>
        <p className="leading-relaxed">
          WeAtBlog started as a place for my daughter to write. Her stories live on her own page,
          with her own voice:{" "}
          <Link to="/@hemitha" className="font-medium text-brand hover:underline">
            @hemitha
          </Link>
          . Mine are at{" "}
          <Link to="/@veera" className="font-medium text-brand hover:underline">
            @veera
          </Link>
          .
        </p>
      </section>

      <section className="flex items-start gap-3 rounded-xl border border-dashed border-line p-5">
        <PenLine className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden="true" />
        <p className="text-muted">
          Every writer here gets their own page and their own link. For now WeAtBlog is a family
          blog, but it's built so more writers can join later.
        </p>
      </section>

      <p className="text-muted">— Veera</p>
    </article>
  );
}
