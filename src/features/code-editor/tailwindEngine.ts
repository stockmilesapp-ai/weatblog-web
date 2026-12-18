import { compile, __unstable__loadDesignSystem } from "tailwindcss";
import indexCss from "tailwindcss/index.css?raw";
import themeCss from "tailwindcss/theme.css?raw";
import preflightCss from "tailwindcss/preflight.css?raw";
import utilitiesCss from "tailwindcss/utilities.css?raw";

// Tailwind v4 compiler browser లోనే: save సమయంలో CSS, preview, autocomplete అన్నీ ఇదే engine.
// Readers కి ఇది ఎప్పుడూ download కాదు (studio code editor chunk లో మాత్రమే).

const stylesheets: Record<string, string> = {
  tailwindcss: indexCss,
  "tailwindcss/theme": themeCss,
  "tailwindcss/theme.css": themeCss,
  "tailwindcss/preflight": preflightCss,
  "tailwindcss/preflight.css": preflightCss,
  "tailwindcss/utilities": utilitiesCss,
  "tailwindcss/utilities.css": utilitiesCss,
  "./theme.css": themeCss,
  "./preflight.css": preflightCss,
  "./utilities.css": utilitiesCss,
};

const options = {
  base: "/",
  async loadStylesheet(id: string, base: string) {
    const content = stylesheets[id];
    if (content == null) throw new Error(`Can't import "${id}" in a post.`);
    return { path: id, base, content };
  },
  async loadModule(): Promise<never> {
    throw new Error("Plugins and JS configs are not supported in posts.");
  },
};

/** Post CSS: Tailwind + post @theme + post సొంత CSS */
export function inputCss(themeAndCustomCss: string) {
  return `@import "tailwindcss";\n${themeAndCustomCss}`;
}

type Compiler = Awaited<ReturnType<typeof compile>>;
const compilers = new Map<string, Promise<Compiler>>();

function compilerFor(css: string) {
  let c = compilers.get(css);
  if (!c) {
    c = compile(inputCss(css), options);
    c.catch(() => compilers.delete(css));
    // పాత themes memory లో పేరుకుపోకూడదు
    if (compilers.size > 5) compilers.delete(compilers.keys().next().value!);
    compilers.set(css, c);
  }
  return c;
}

/** HTML లోని class విలువల నుంచి Tailwind candidates. DOM తో చదువుతాం: &amp; లాంటివి decode కావాలి ([&_a]:…) */
export function extractCandidates(html: string) {
  const out = new Set<string>();
  const doc = new DOMParser().parseFromString(html, "text/html");
  for (const el of Array.from(doc.querySelectorAll("[class]"))) {
    for (const token of (el.getAttribute("class") ?? "").split(/\s+/)) {
      if (token) out.add(token);
    }
  }
  return [...out];
}

/**
 * Post script లోని classes (classList.add("hidden"), `${done ? 'bg-green-600' : 'bg-red-700'}`).
 * Quotes, spaces, ${ } దగ్గర విరిచి ప్రతి ముక్కా candidate: Tailwind తెలియనివి వదిలేస్తుంది.
 */
export function extractScriptCandidates(script: string) {
  return script.split(/[\s"'`{}<>;,=()]+|\$\{/).filter((t) => t && /^[!-]?[a-z@[]/.test(t) && t.length < 120);
}

/** ఈ post కి కావాల్సిన CSS మాత్రమే (వాడిన classes + preflight + theme variables) */
export async function buildCss(themeAndCustomCss: string, html: string, script = "") {
  const compiler = await compilerFor(themeAndCustomCss);
  const candidates = new Set([...extractCandidates(html), ...extractScriptCandidates(script)]);
  return compiler.build([...candidates]);
}

// ---------- autocomplete ----------

type DesignSystem = Awaited<ReturnType<typeof __unstable__loadDesignSystem>>;
const systems = new Map<string, Promise<DesignSystem>>();

export function designSystemFor(themeAndCustomCss: string) {
  let s = systems.get(themeAndCustomCss);
  if (!s) {
    s = __unstable__loadDesignSystem(inputCss(themeAndCustomCss), options);
    s.catch(() => systems.delete(themeAndCustomCss));
    if (systems.size > 3) systems.delete(systems.keys().next().value!);
    systems.set(themeAndCustomCss, s);
  }
  return s;
}
