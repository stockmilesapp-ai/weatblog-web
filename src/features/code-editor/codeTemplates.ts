// కొత్త Code post లో మొదటి document, Claude / ChatGPT కి ఇచ్చే prompt

export const STARTER_SOURCE = `<!DOCTYPE html>
<html lang="en">
<head>
<title>My new post</title>
<meta name="description" content="One or two sentences for the post card and link previews.">
<meta name="keywords" content="personal-finance, india">
<style type="text/tailwindcss">
  @theme {
    --color-paper: #fffdf8;
    --color-gold: #b8860b;
    --color-gold-soft: #fbf3dc;
  }
</style>
</head>
<body class="bg-paper text-stone-800 font-serif text-lg leading-relaxed">

<header class="bg-gradient-to-b from-stone-900 to-stone-700 py-14 text-white">
  <div class="mx-auto max-w-3xl px-5">
    <p class="mb-3 font-sans text-xs tracking-[0.15em] text-amber-300 uppercase">Category · Month 2026</p>
    <h1 class="mb-4 text-4xl font-bold leading-tight">My new post</h1>
    <p class="text-lg text-stone-200">A short line that pulls the reader in.</p>
  </div>
</header>

<main class="mx-auto max-w-3xl px-5 py-10">
  <p class="mb-5">Start writing here. Type <code>class="</code> to see Tailwind suggestions,
  or an Emmet abbreviation like <code>div.card>p*2</code> and press Tab.</p>

  <div class="my-6 rounded-r-xl border-l-4 border-gold bg-gold-soft p-5">
    <h4 class="mb-2 font-sans text-sm font-semibold tracking-wider uppercase">Tip</h4>
    <p>Use <strong>Insert image</strong> above to add photos.</p>
  </div>
</main>

</body>
</html>
`;

export const CODE_AI_PROMPT = `Write the blog post as ONE complete HTML document for the WeAtBlog code editor.

Rules:
- Style ONLY with Tailwind CSS v4 utility classes in class="…". No <script> tags at all
  (no Tailwind CDN, no tailwind.config). The site compiles Tailwind itself.
- Custom colors / fonts go in the <head> like this:
  <style type="text/tailwindcss">
    @theme { --color-gold: #b8860b; --color-gold-soft: #fbf3dc; --font-serif: Georgia, serif; }
  </style>
  Then use them as bg-gold, text-gold-soft, font-serif.
- Put page-level classes (background, font, text size) on <body>.
- Include <title>, <meta name="description"> (used for the post card) and
  <meta name="keywords" content="topic-one, topic-two"> (up to 5 short topics).
- Images: <img src="FILE_NAME.jpg" alt="short description" class="…">. I will upload the files.
- YouTube: <iframe src="https://www.youtube.com/embed/VIDEO_ID" class="aspect-video w-full"></iframe>
- Two languages (optional), without JavaScript: wrap each text in <span class="en">…</span>
  and <span class="te">…</span>, add this CSS in the <style> block:
    html[lang="te"] .en { display: none; }  html:not([lang="te"]) .te { display: none; }
  and switch buttons (the site handles the click and remembers the choice):
    <button type="button" data-lang="en" class="… aria-pressed:bg-stone-800 aria-pressed:text-white">EN</button>
    <button type="button" data-lang="te" class="… aria-pressed:bg-stone-800 aria-pressed:text-white">తెలుగు</button>
  Set the default language with <html lang="en"> or <html lang="te">.
- No forms, other buttons, position: fixed, external fonts or external CSS.
- Notes for me (not for readers) go in HTML comments: <!-- check this number -->
`;
