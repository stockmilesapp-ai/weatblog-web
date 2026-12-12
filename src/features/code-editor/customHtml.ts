import { normalizeTags } from "@/features/posts/postFields";
import DOMPurify from "dompurify";
import { YOUTUBE_EMBED, youtubeId } from "@/features/posts/sanitize";
import type { CardFields } from "@/features/posts/postFields";

// Code mode post: writer రాసిన HTML document (head + body) → మనం దాచేవి:
//   html: <div data-post-root lang="…"><div data-post-body class="body classes">…sanitized body…</div></div>
//   css:  Tailwind compile (tailwindEngine.buildCss) కి ఇచ్చే theme + సొంత CSS
// Scripts ఎప్పుడూ run కావు: Tailwind Play CDN, tailwind.config JS కూడా. Config ని text గా చదువుతాం.

export type ParsedSource = {
  title: string | null;
  description: string | null;
  /** <meta name="keywords"> → post tags (writer tags ఇవ్వకపోతే) */
  keywords: string[];
  /** Sanitize అయిన body (data-post-body wrapper తో) */
  html: string;
  /** @theme + <style> CSS: compile కి input */
  styles: string;
  notes: string[];
  warnings: string[];
};

export const BODY_ATTR = "data-post-body";
/** <html> కి బదులు: lang, dir, class ఇక్కడ. `html[lang="te"] .x` లాంటి CSS దీనికి match అవుతుంది */
export const ROOT_ATTR = "data-post-root";

const purify = DOMPurify(window);

purify.addHook("uponSanitizeAttribute", (_node, data) => {
  if (data.attrName === "style") data.attrValue = safeCss(data.attrValue);
});

purify.addHook("afterSanitizeAttributes", (node) => {
  const el = node as Element;
  if (el.tagName === "IFRAME") {
    // YouTube మాత్రమే, nocookie embed గా
    const id = youtubeId(el.getAttribute("src") ?? "");
    const src = id ? `https://www.youtube-nocookie.com/embed/${id}` : "";
    if (!YOUTUBE_EMBED.test(src)) {
      el.remove();
      return;
    }
    el.setAttribute("src", src);
    el.setAttribute("loading", "lazy");
    el.setAttribute("allowfullscreen", "");
    el.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
  }
  if (el.tagName === "IMG") {
    // Firestore image (data-image-id) అయితే src మనమే పెడతాం. బయటి images: https మాత్రమే
    if (el.getAttribute("data-image-id")) el.removeAttribute("src");
    else if (!/^(https:|data:image\/)/i.test(el.getAttribute("src") ?? "")) el.removeAttribute("src");
    el.setAttribute("loading", "lazy");
  }
  if (el.tagName === "BUTTON") {
    // Buttons language switch (data-lang) కోసం మాత్రమే: form పనులు ఏవీ చేయలేవు
    el.setAttribute("type", "button");
    for (const name of ["form", "formaction", "formmethod", "formtarget", "formenctype", "name", "value"]) {
      el.removeAttribute(name);
    }
    const lang = el.getAttribute("data-lang");
    if (lang && !/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/.test(lang)) el.removeAttribute("data-lang");
  }
  if (el.tagName === "A" && /^https?:\/\//i.test(el.getAttribute("href") ?? "")) {
    el.setAttribute("target", "_blank");
    el.setAttribute("rel", "noopener noreferrer nofollow");
  }
});

/**
 * CSS ని సురక్షితంగా: బయటి files (@import, url()) వద్దు, page మీద తేలే (position: fixed) boxes వద్దు.
 * Post CSS reader page మీద phishing overlay లాగా కనిపించకూడదు.
 */
export function safeCss(css: string) {
  return css
    .replace(/@import[^;]*;?/gi, "")
    .replace(/url\(\s*(['"]?)(?!data:image\/)[^)]*\)/gi, "none")
    .replace(/position\s*:\s*fixed/gi, "position:absolute")
    .replace(/expression\s*\(|behavior\s*:|-moz-binding/gi, "");
}

/**
 * :root / html → [data-post-root], body → [data-post-body] wrapper divs.
 * ఒక్కో selector ని ఒక్క selector తోనే మార్చాలి: ":root,:host" లాంటి list పెడితే
 * `html[lang="te"] .en {display:none}` → `:root, …` అయి మొత్తం page దాగిపోతుంది.
 * Wrapper div iframe preview లో, Shadow DOM reader లో రెండింటిలో ఒకేలా పనిచేస్తుంది.
 */
export function scopeSelectors(css: string) {
  return css
    .replace(/:root\b/g, `[${ROOT_ATTR}]`)
    .replace(/(^|[\s,}>+~(])html(?=[\s,{.:#[>+~)])/g, `$1[${ROOT_ATTR}]`)
    .replace(/(^|[\s,}>+~(])body(?=[\s,{.:#[>+~)])/g, `$1[${BODY_ATTR}]`);
}

export function parseSource(source: string): ParsedSource {
  const doc = new DOMParser().parseFromString(source, "text/html");
  const notes: string[] = [];
  const warnings: string[] = [];

  // Comments: writer కోసం notes, post లోకి కాదు
  const walker = doc.createTreeWalker(doc, NodeFilter.SHOW_COMMENT);
  const comments: Comment[] = [];
  while (walker.nextNode()) comments.push(walker.currentNode as Comment);
  for (const c of comments) {
    const text = c.data.trim();
    if (text && !text.startsWith("[if")) notes.push(text);
    c.remove();
  }

  const title =
    doc.title.trim() || doc.querySelector("h1")?.textContent?.trim() || null;
  const description =
    doc.querySelector('meta[name="description"]')?.getAttribute("content")?.trim() ||
    doc.querySelector('meta[property="og:description"]')?.getAttribute("content")?.trim() ||
    null;

  // <style> (సాధారణ CSS, type="text/tailwindcss" రెండూ) → compile input
  const styleParts: string[] = [];
  for (const style of Array.from(doc.querySelectorAll("style"))) {
    styleParts.push(style.textContent ?? "");
    style.remove();
  }

  // <script>: run చేయం. tailwind.config ఉంటే అందులోని theme ని చదువుతాం
  let removedScripts = 0;
  for (const script of Array.from(doc.querySelectorAll("script"))) {
    const text = script.textContent ?? "";
    if (/tailwind\.config\s*=/.test(text)) {
      const { css, problem } = tailwindConfigToTheme(text);
      if (css) styleParts.unshift(css);
      if (problem) warnings.push(problem);
    } else if (!/cdn\.tailwindcss\.com/.test(script.getAttribute("src") ?? "")) {
      removedScripts++;
    }
    script.remove();
  }
  if (removedScripts)
    warnings.push(
      `${removedScripts} script(s) removed. Posts can't run JavaScript. ` +
        `For a language switch use <button data-lang="en">, see the Copy AI prompt rules.`,
    );

  const links = doc.querySelectorAll('link[rel="stylesheet"]').length;
  if (links) warnings.push(`${links} external stylesheet(s) (like web fonts) are not loaded.`);

  const wrapper = doc.createElement("div");
  wrapper.setAttribute(BODY_ATTR, "");
  const bodyClass = doc.body.getAttribute("class");
  if (bodyClass) wrapper.setAttribute("class", bodyClass);
  const bodyStyle = doc.body.getAttribute("style");
  if (bodyStyle) wrapper.setAttribute("style", bodyStyle);
  wrapper.append(...Array.from(doc.body.childNodes));

  // <html lang="en" class="…"> → root wrapper (lang మీద ఆధారపడే CSS కోసం)
  const root = doc.createElement("div");
  root.setAttribute(ROOT_ATTR, "");
  for (const name of ["lang", "dir", "class", "style"]) {
    const value = doc.documentElement.getAttribute(name);
    if (value) root.setAttribute(name, value);
  }
  root.append(wrapper);

  const html = sanitizeCustomBody(root.outerHTML);

  const keywords = normalizeTags(
    (doc.querySelector('meta[name="keywords"]')?.getAttribute("content") ?? "").split(","),
  );

  return {
    title,
    description,
    keywords,
    html,
    styles: scopeSelectors(safeCss(styleParts.join("\n"))),
    notes,
    warnings,
  };
}

/**
 * Body sanitize: classes, inline styles, SVG ఉంటాయి; scripts, events, forms, బయటి iframes పోతాయి.
 * Reader page లో కూడా మళ్ళీ ఇదే (Firestore లో ఉన్నది మార్చబడి ఉండొచ్చు).
 */
export function sanitizeCustomBody(html: string) {
  return purify.sanitize(html, {
    ADD_TAGS: ["iframe"],
    ADD_ATTR: ["target", "allowfullscreen", "loading", BODY_ATTR, ROOT_ATTR],
    FORBID_TAGS: [
      "script", "style", "link", "meta", "base", "form", "input", "select",
      "textarea", "object", "embed", "frame", "frameset", "noscript", "template",
    ],
  });
}

/** Compile అయిన CSS కి చివరి safety (Tailwind `fixed` class కూడా absolute అవుతుంది) */
export function finalCss(css: string) {
  return safeCss(css);
}

// ---------- tailwind.config (Play CDN) → @theme ----------

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

/**
 * `tailwind.config = { theme: { extend: { colors, fontFamily } } }` ని JS run చేయకుండా చదవడం.
 * Object literal → JSON (keys కి quotes, ' → ", trailing commas తీసేయడం). కుదరకపోతే warning.
 */
export function tailwindConfigToTheme(script: string): { css: string; problem?: string } {
  const start = script.indexOf("{", script.search(/tailwind\.config\s*=/));
  let depth = 0;
  let end = -1;
  for (let i = start; i >= 0 && i < script.length; i++) {
    if (script[i] === "{") depth++;
    else if (script[i] === "}" && --depth === 0) {
      end = i;
      break;
    }
  }
  if (start < 0 || end < 0) return { css: "", problem: "Couldn't read tailwind.config." };

  const json = script
    .slice(start, end + 1)
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:"'])\/\/.*$/gm, "$1")
    .replace(/'((?:[^'\\]|\\.)*)'/g, (_m, inner: string) => JSON.stringify(inner.replace(/\\'/g, "'")))
    .replace(/([{,]\s*)([A-Za-z_$][\w$-]*)\s*:/g, '$1"$2":')
    .replace(/,\s*([}\]])/g, "$1");

  let config: { theme?: Record<string, Json> & { extend?: Record<string, Json> } };
  try {
    config = JSON.parse(json);
  } catch {
    return {
      css: "",
      problem:
        "tailwind.config uses JavaScript we can't read. Move custom colors into <style type=\"text/tailwindcss\">@theme { … }</style>.",
    };
  }

  const theme = { ...(config.theme ?? {}), ...(config.theme?.extend ?? {}) };
  const lines: string[] = [];
  const add = (prefix: string, value: Json, path: string[] = []) => {
    if (typeof value === "string" || typeof value === "number") {
      const name = path.filter((p) => p !== "DEFAULT").join("-");
      lines.push(`  --${prefix}${name ? `-${name}` : ""}: ${value};`);
    } else if (Array.isArray(value)) {
      const name = path.join("-");
      lines.push(`  --${prefix}-${name}: ${value.map(String).join(", ")};`);
    } else if (value && typeof value === "object") {
      for (const [k, v] of Object.entries(value)) add(prefix, v, [...path, k]);
    }
  };

  const map: Record<string, string> = {
    colors: "color",
    fontFamily: "font",
    borderRadius: "radius",
    boxShadow: "shadow",
    fontSize: "text",
    spacing: "spacing",
  };
  const skipped: string[] = [];
  for (const [key, value] of Object.entries(theme)) {
    if (key === "extend") continue;
    if (map[key]) add(map[key], value);
    else skipped.push(key);
  }

  return {
    css: lines.length ? `@theme {\n${lines.join("\n")}\n}` : "",
    problem: skipped.length ? `tailwind.config: ${skipped.join(", ")} not supported (only colors, fonts, radius, shadows, font sizes, spacing).` : undefined,
  };
}

// ---------- card fields ----------

export function customHtmlFields(html: string, description: string | null): CardFields {
  const body = new DOMParser().parseFromString(html, "text/html").body;
  const imageIds = [
    ...new Set(
      Array.from(body.querySelectorAll("img[data-image-id]")).map(
        (img) => img.getAttribute("data-image-id")!,
      ),
    ),
  ];
  const text = (body.textContent ?? "").replace(/\s+/g, " ").trim();
  const wordCount = text ? text.split(" ").length : 0;
  const firstP = body.querySelector("p")?.textContent?.replace(/\s+/g, " ").trim() ?? "";
  const excerptSource = description || firstP;

  return {
    excerpt: excerptSource.length > 200 ? `${excerptSource.slice(0, 199)}…` : excerptSource,
    coverImageId: imageIds[0] ?? null,
    imageIds,
    wordCount,
    readingMinutes: Math.max(1, Math.ceil(wordCount / 200)),
  };
}
