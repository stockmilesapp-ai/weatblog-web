import { useEffect } from "react";
import { Link } from "react-router";

// /privacy: సరళమైన మాటల్లో. Text మార్చాలంటే ఇక్కడే. Share preview: scripts/prerender-share.mjs (STATIC_PAGES)
const sections: { title: string; body: string[] }[] = [
  {
    title: "What we get when you sign in with Google",
    body: [
      "Your name, email address and profile photo. We never see your Google password.",
      "Readers sign in only to comment. Writers sign in to write in the Studio.",
    ],
  },
  {
    title: "What other people see",
    body: [
      "When you comment, your Google name and photo appear next to your comment.",
      "Your email address is never shown to anyone, and is not saved with your comments.",
    ],
  },
  {
    title: "What we don't do",
    body: [
      "We don't sell, rent or share your email or profile with anyone.",
      "We don't send you marketing emails, and we don't use your Google account for ads.",
    ],
  },
  {
    title: "Ads",
    body: [
      "WeAtBlog may show ads on its pages in the future (for example Google AdSense). Ad providers may use cookies to choose ads. We will update this page before ads start.",
    ],
  },
  {
    title: "Your comments, your choice",
    body: [
      "You can delete your own comment at any time with the 🗑 button next to it.",
      "Writers can remove comments on their posts, and the site owner can remove any comment or stop an account from commenting.",
      "To remove your account completely, contact the site owner through the writer's page.",
    ],
  },
];

export default function PrivacyPage() {
  useEffect(() => {
    document.title = "Privacy · WeAtBlog";
  }, []);

  return (
    <article className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold sm:text-4xl">Privacy</h1>
        <p className="text-muted">Plain words about what WeAtBlog keeps, and why. Last updated December 2026.</p>
      </header>
      {sections.map((section) => (
        <section key={section.title} className="flex flex-col gap-2">
          <h2 className="text-xl font-semibold">{section.title}</h2>
          {section.body.map((text) => (
            <p key={text} className="leading-relaxed text-ink">
              {text}
            </p>
          ))}
        </section>
      ))}
      <p className="text-sm text-muted">
        <Link to="/" className="text-brand hover:underline">
          ← Back to stories
        </Link>
      </p>
    </article>
  );
}
