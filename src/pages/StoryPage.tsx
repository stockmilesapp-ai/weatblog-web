import { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  ArrowRight,
  Code2,
  FileCode2,
  Lock,
  MapPin,
  MessageCircle,
  PenLine,
  Smartphone,
  Sprout,
  Wallet,
} from "lucide-react";
import { getWriter, type Writer } from "@/features/posts/posts";

// The WeAtBlog Story (/story): WeAtBlog ఎందుకు కట్టాను. Platform గురించి, ఏ writer కీ కాదు.
// "About" అనే పేరు writer సొంత pages (/@handle/about) కోసం వదిలేశాం, కలగాపులగం కాకూడదు.
// Text మార్చాలంటే ఇక్కడే. Share preview: scripts/prerender-share.mjs (STATIC_PAGES)
// నిజమైన facts మాత్రమే: కొత్తవి (experience years, companies) Veera ఇస్తేనే add చేయాలి.

const FACTS = [
  { value: "14 acres", label: "of black soil" },
  { value: "Andhra Pradesh", label: "back home" },
  { value: "2028", label: "first season in the field" },
  { value: "Day 1", label: "of farming knowledge" },
] as const;

const TRACKS = [
  {
    icon: Sprout,
    title: "Farming",
    tag: "farming",
    lead: "From zero to a working farm.",
    text: "Soil testing, crop choices, water, costs and the mistakes in between. Each lesson is written the week I learn it, in English and Telugu.",
  },
  {
    icon: Code2,
    title: "Technology",
    tag: "technology",
    lead: "How real web apps get built.",
    text: "The engineering I do every day: architecture, security, performance and the trade-offs behind them, starting with how this platform was made.",
  },
] as const;

// Platform లో నిజంగా ఉన్నవి మాత్రమే
const BUILT = [
  {
    icon: PenLine,
    title: "Two ways to write",
    text: "A rich-text editor with images and autosave, and a code mode with a live editor and Tailwind CSS compiled right in the browser.",
  },
  {
    icon: Lock,
    title: "Safe by design",
    text: "Every post is sanitized and never runs scripts. Firestore security rules decide who can read and write, tested against an emulator.",
  },
  {
    icon: Smartphone,
    title: "Works like an app",
    text: "Installable on a phone, fast on slow networks, and readable offline once a story has been opened.",
  },
  {
    icon: MessageCircle,
    title: "Made to be shared",
    text: "Every writer and every story gets its own preview card on WhatsApp and social media, generated at deploy time.",
  },
  {
    icon: FileCode2,
    title: "English + Telugu",
    text: "Stories can switch language with one tap, so the same lesson reaches readers in the language they think in.",
  },
  {
    icon: Wallet,
    title: "Zero running cost",
    text: "React, TypeScript and Firebase on the free tier. No servers to pay for, so the writing can stay free to read.",
  },
] as const;

export default function StoryPage() {
  const [veera, setVeera] = useState<Writer | null>(null);

  useEffect(() => {
    document.title = "The WeAtBlog Story";
    getWriter("veera")
      .then(setVeera)
      .catch(() => setVeera(null));
  }, []);

  return (
    <article className="flex flex-col gap-16 pb-6 sm:gap-20">
      {/* Hero */}
      <header className="flex flex-col gap-6">
        <p className="text-sm font-semibold tracking-[0.2em] text-brand uppercase">
          The WeAtBlog Story
        </p>
        <h1 className="text-4xl leading-[1.1] font-bold tracking-tight sm:text-6xl">
          From writing code
          <br />
          <span className="text-brand">to growing crops.</span>
        </h1>
        <p className="max-w-2xl text-lg leading-relaxed text-muted sm:text-xl">
          A software engineer is going back home to farm 14 acres of black soil, starting with no
          farming experience at all. WeAtBlog is where every lesson gets written down, in public.
        </p>

        <Link
          to="/@veera"
          className="group mt-2 flex w-fit items-center gap-4 rounded-2xl border border-line bg-surface p-3 pr-5 transition-colors hover:border-brand"
        >
          {veera?.photoURL ? (
            <img
              src={veera.photoURL}
              alt=""
              referrerPolicy="no-referrer"
              className="size-14 rounded-full object-cover"
            />
          ) : (
            <span className="flex size-14 items-center justify-center rounded-full bg-brand text-xl font-bold text-on-brand">
              V
            </span>
          )}
          <span className="flex flex-col">
            <span className="font-semibold">{veera?.displayName ?? "Veera"}</span>
            <span className="text-sm text-muted">Software engineer · Farmer in the making</span>
          </span>
          <ArrowRight
            className="ml-2 size-4 text-brand transition-transform group-hover:translate-x-1"
            aria-hidden="true"
          />
        </Link>
      </header>

      {/* Facts */}
      <section aria-label="At a glance" className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-4">
        {FACTS.map(({ value, label }) => (
          <div key={value} className="flex flex-col gap-1 bg-surface p-5">
            <span className="text-xl font-bold sm:text-2xl">{value}</span>
            <span className="text-sm text-muted">{label}</span>
          </div>
        ))}
      </section>

      {/* Why */}
      <section className="flex flex-col gap-5">
        <h2 className="text-2xl font-bold sm:text-3xl">Why I'm doing this in public</h2>
        <div className="flex flex-col gap-4 text-lg leading-relaxed">
          <p>
            I've spent years as a software engineer, building web applications for a living. Good
            engineering taught me one habit above all: understand the system before you change it.
            So before I plant a single seed, I'm studying the soil, the water and the economics of
            farming, one lesson at a time.
          </p>
          <p>
            Writing it down keeps me honest, and it might save someone else a season of mistakes.
            If you're a farmer, a gardener, a fellow engineer thinking about going back to the
            land, or simply curious, this is for you.
          </p>
        </div>
        <blockquote className="border-l-4 border-brand pl-5 text-xl font-medium italic sm:text-2xl">
          “Learn it properly, then share it freely.”
        </blockquote>
      </section>

      {/* Two tracks */}
      <section className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h2 className="text-2xl font-bold sm:text-3xl">Two tracks, one notebook</h2>
          <p className="text-muted">Pick the one you came for, or follow both.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {TRACKS.map(({ icon: Icon, title, tag, lead, text }) => (
            <Link
              key={tag}
              to={`/?tag=${tag}`}
              className="group flex flex-col gap-3 rounded-2xl border border-line bg-surface p-6 transition-colors hover:border-brand"
            >
              <span className="flex size-11 items-center justify-center rounded-xl bg-brand/10">
                <Icon className="size-6 text-brand" aria-hidden="true" />
              </span>
              <span className="text-xl font-bold">{title}</span>
              <span className="font-medium">{lead}</span>
              <span className="text-muted">{text}</span>
              <span className="mt-auto flex items-center gap-1 pt-2 text-sm font-semibold text-brand">
                Read {title.toLowerCase()} stories
                <ArrowRight
                  className="size-4 transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Built from scratch */}
      <section className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h2 className="text-2xl font-bold sm:text-3xl">Built from scratch, by the author</h2>
          <p className="max-w-2xl text-muted">
            WeAtBlog isn't a template or a hosted blog service. I designed and built the whole
            platform myself, and it's the first case study for the technology track.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {BUILT.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex flex-col gap-2 rounded-2xl border border-line p-5">
              <Icon className="size-5 text-brand" aria-hidden="true" />
              <h3 className="font-semibold">{title}</h3>
              <p className="text-sm leading-relaxed text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Family */}
      <section className="flex flex-col gap-5 rounded-3xl bg-brand/5 p-6 sm:p-10">
        <h2 className="text-2xl font-bold sm:text-3xl">It started as a gift for my daughter</h2>
        <p className="max-w-2xl text-lg leading-relaxed">
          The first reason I built WeAtBlog was to give my daughter a place to find her own voice.
          She writes about the things that matter to her, on her own page, in her own words.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/@hemitha"
            className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 font-semibold text-on-brand transition-opacity hover:opacity-90"
          >
            Read Hemitha's stories
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <Link
            to="/@veera"
            className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-5 py-2.5 font-semibold transition-colors hover:border-brand"
          >
            Read Veera's stories
          </Link>
        </div>
      </section>

      {/* What's next */}
      <section className="flex flex-col gap-4">
        <h2 className="text-2xl font-bold sm:text-3xl">What's next</h2>
        <p className="max-w-2xl text-lg leading-relaxed">
          Today WeAtBlog is a family blog. It's built so that any writer can have their own page,
          their own link and their own audience, and it will open to more writers as it grows.
        </p>
        <p className="flex items-center gap-2 text-muted">
          <MapPin className="size-4 text-brand" aria-hidden="true" />
          Written between a laptop and a field in Andhra Pradesh.
        </p>
      </section>

      <footer className="flex flex-col gap-1 border-t border-line pt-8">
        <span className="font-semibold">— Veera</span>
        <span className="text-sm text-muted">Founder & builder, WeAtBlog</span>
      </footer>
    </article>
  );
}
