import DOMPurify from "dompurify";
import { marked } from "marked";
import { MAX_FILE_MB, registerUpload } from "@/features/editor/imageUploads";
import { youtubeId } from "@/features/posts/sanitize";
import { isCalloutType, type CalloutType } from "@/features/editor/extensions/Callout";

// వేరే tool లో / AI తో రాసిన post ని మన editor కి తగ్గట్టు మార్చడం:
//   Markdown → HTML → comments (notes) వేరు → title → callouts, YouTube, images గుర్తింపు
//   → DOMPurify (script, style, forms, బయటి iframes పోతాయి) → headings సరిచేయడం
//   → images: base64 / URL / local file / srcset / inline SVG → Firestore upload queue

export type ImportFormat = "auto" | "html" | "markdown";

export type ImportReport = {
  counts: {
    headings: number;
    paragraphs: number;
    images: number;
    tables: number;
    callouts: number;
    videos: number;
  };
  failedImages: { label: string; reason: string }[];
  removed: Record<string, number>;
  notes: string[];
};

export type PreparedImport = {
  html: string;
  title: string | null;
  uploadKeys: string[];
  report: ImportReport;
};

const MAX_IMAGES = 30;

// Report లో చూపించాల్సినవి (div, span లాంటి wrappers మౌనంగా పోతాయి, లోపలి text ఉంటుంది)
const REPORTED_TAGS = new Set([
  "script", "style", "iframe", "form", "input", "button", "select", "textarea",
  "video", "audio", "embed", "object", "canvas", "link",
]);

export function detectFormat(text: string, fileName?: string): Exclude<ImportFormat, "auto"> {
  if (fileName && /\.(md|markdown)$/i.test(fileName)) return "markdown";
  if (fileName && /\.html?$/i.test(fileName)) return "html";
  return /<(p|div|h[1-6]|article|section|ul|ol|table|img|br|html|body)\b[^>]*>/i.test(text)
    ? "html"
    : "markdown";
}

export async function prepareImport(options: {
  text: string;
  format: ImportFormat;
  fileName?: string;
  /** HTML లో local paths (images/a.png) కి writer ఎంచుకున్న files */
  localFiles: File[];
  postId: string;
}): Promise<PreparedImport> {
  const format =
    options.format === "auto" ? detectFormat(options.text, options.fileName) : options.format;
  const source =
    format === "markdown"
      ? (marked.parse(options.text, { async: false, gfm: true }) as string)
      : options.text;

  const doc = new DOMParser().parseFromString(source, "text/html");
  const notes = takeComments(doc);
  const title = takeTitle(doc);
  const root = doc.querySelector("article") ?? doc.querySelector("main") ?? doc.body;

  const svgs = extractSvgs(root);
  unwrapPictures(root);
  markImageSources(root);
  markCallouts(root);
  const removedIframes = convertIframes(root);

  const removed = countUnsupported(root);
  if (removedIframes) removed.iframe = (removed.iframe ?? 0) + removedIframes;

  const body = new DOMParser().parseFromString(sanitizeImport(root.innerHTML), "text/html").body;
  normalizeHeadings(body);
  // Image రాని చోట్ల పెట్టే పసుపు boxes ని లెక్కలోకి తీసుకోకూడదు: ముందే లెక్కపెట్టాలి
  const paragraphs = body.querySelectorAll("p").length;
  const callouts = body.querySelectorAll("[data-callout]").length;
  const { uploadKeys, failedImages } = await importImages(body, svgs, options);

  return {
    html: body.innerHTML,
    title,
    uploadKeys,
    report: {
      counts: {
        headings: body.querySelectorAll("h2, h3").length,
        paragraphs,
        images: uploadKeys.length,
        tables: body.querySelectorAll("table").length,
        callouts,
        videos: body.querySelectorAll("[data-youtube-video]").length,
      },
      failedImages,
      removed,
      notes,
    },
  };
}

// ---------- steps ----------

/** <!-- comments -->: AI tools writer కి వదిలే సూచనలు. Post లోకి కాదు, report లోకి */
function takeComments(doc: Document) {
  const notes: string[] = [];
  const walker = doc.createTreeWalker(doc, NodeFilter.SHOW_COMMENT);
  const comments: Comment[] = [];
  while (walker.nextNode()) comments.push(walker.currentNode as Comment);
  for (const c of comments) {
    const text = c.data.trim();
    if (text && !text.startsWith("[if") && !text.startsWith("<!")) notes.push(text);
    c.remove();
  }
  return notes;
}

/** మొదటి <h1> (లేదా <title>) = post title. Content లో H1 వద్దు */
function takeTitle(doc: Document) {
  const h1 = doc.body.querySelector("h1");
  const fromH1 = h1?.textContent?.trim();
  if (h1 && fromH1) {
    h1.remove();
    return fromH1.slice(0, 150);
  }
  return doc.title.trim().slice(0, 150) || null;
}

/** Inline <svg>: sanitize వాటిని తీసేస్తుంది, అందుకే ముందే image గా మార్చి దాచుకుంటాం */
function extractSvgs(root: Element) {
  const svgs: string[] = [];
  for (const svg of Array.from(root.querySelectorAll("svg"))) {
    if (svg.parentElement?.closest("svg")) continue;
    if (!svg.getAttribute("xmlns")) svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    // Size లేని SVG ని browser decode చేస్తే 0px: viewBox నుంచి పెద్ద size ఇస్తాం
    const box = svg.getAttribute("viewBox")?.split(/[\s,]+/).map(Number);
    if (box?.length === 4 && box[2] > 0 && box[3] > 0) {
      const scale = 1200 / Math.max(box[2], box[3]);
      svg.setAttribute("width", String(Math.round(box[2] * scale)));
      svg.setAttribute("height", String(Math.round(box[3] * scale)));
    }
    const img = root.ownerDocument.createElement("img");
    img.setAttribute("data-import-svg", String(svgs.length));
    img.setAttribute(
      "alt",
      svg.getAttribute("aria-label") ?? svg.querySelector("title")?.textContent ?? "",
    );
    svgs.push(new XMLSerializer().serializeToString(svg));
    svg.replaceWith(img);
  }
  return svgs;
}

/** <picture>: లోపలి <img> చాలు. img కి src లేకపోతే మొదటి <source> */
function unwrapPictures(root: Element) {
  for (const picture of Array.from(root.querySelectorAll("picture"))) {
    const img = picture.querySelector("img");
    if (!img) {
      picture.remove();
      continue;
    }
    const source = picture.querySelector("source[srcset]");
    if (!img.getAttribute("src") && !img.getAttribute("srcset") && source) {
      img.setAttribute("srcset", source.getAttribute("srcset") ?? "");
    }
    picture.replaceWith(img);
  }
}

/** srcset లో అతి పెద్దది, లేకపోతే src: data-import-src లో */
function markImageSources(root: Element) {
  for (const img of Array.from(root.querySelectorAll("img"))) {
    const best = largestFromSrcset(img.getAttribute("srcset")) ?? img.getAttribute("src");
    if (best) img.setAttribute("data-import-src", best.trim());
    img.removeAttribute("src");
    img.removeAttribute("srcset");
  }
}

function largestFromSrcset(srcset: string | null) {
  if (!srcset) return null;
  let best: { url: string; size: number } | null = null;
  for (const part of srcset.split(/,\s+/)) {
    const [url, descriptor = "1x"] = part.trim().split(/\s+/);
    const size = parseFloat(descriptor) || 1;
    if (url && (!best || size > best.size)) best = { url, size };
  }
  return best?.url ?? null;
}

const CALLOUT_CLASS =
  /\b(callout|admonition|alert|notice|note|tip|hint|info|success|important|warning|caution|danger|error)\b/i;

function calloutTypeFrom(text: string): CalloutType {
  const t = text.toLowerCase();
  if (/danger|error|caution/.test(t)) return "danger";
  if (/warning|important/.test(t)) return "warning";
  if (/success|tip|hint/.test(t)) return "success";
  return "info";
}

/** Callout గా కనిపించేవి → <div data-callout="…"> */
function markCallouts(root: Element) {
  const doc = root.ownerDocument;
  const toCallout = (el: Element, type: CalloutType) => {
    const div = doc.createElement("div");
    div.setAttribute("data-callout", type);
    div.append(...Array.from(el.childNodes));
    el.replaceWith(div);
  };

  for (const el of Array.from(root.querySelectorAll("[data-callout], aside, [role='note'], div[class], section[class]"))) {
    const existing = el.getAttribute("data-callout");
    if (existing !== null) {
      toCallout(el, isCalloutType(existing) ? existing : calloutTypeFrom(existing));
      continue;
    }
    const cls = el.getAttribute("class") ?? "";
    if (el.tagName === "ASIDE" || el.getAttribute("role") === "note" || CALLOUT_CLASS.test(cls)) {
      toCallout(el, calloutTypeFrom(cls));
    }
  }

  // GitHub Markdown alerts: > [!NOTE] / [!TIP] / [!IMPORTANT] / [!WARNING] / [!CAUTION]
  for (const quote of Array.from(root.querySelectorAll("blockquote"))) {
    const first = quote.querySelector("p");
    const match = first?.innerHTML.match(/^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*(<br\s*\/?>)?/i);
    if (!first || !match) continue;
    first.innerHTML = first.innerHTML.slice(match[0].length);
    if (!first.textContent?.trim()) first.remove();
    toCallout(quote, calloutTypeFrom(match[1]));
  }
}

/** YouTube iframes → editor YouTube node. మిగతా iframes పోతాయి (count return) */
function convertIframes(root: Element) {
  let removed = 0;
  for (const iframe of Array.from(root.querySelectorAll("iframe"))) {
    const id = youtubeId(iframe.getAttribute("src") ?? "");
    if (!id) {
      iframe.remove();
      removed++;
      continue;
    }
    const wrapper = root.ownerDocument.createElement("div");
    wrapper.setAttribute("data-youtube-video", "");
    const clean = root.ownerDocument.createElement("iframe");
    clean.setAttribute("src", `https://www.youtube-nocookie.com/embed/${id}`);
    wrapper.append(clean);
    iframe.replaceWith(wrapper);
  }
  return removed;
}


const importPurify = DOMPurify(window);

/** Sanitize తీసేసే ముఖ్యమైనవి: report కోసం ముందే లెక్క */
function countUnsupported(root: Element) {
  const removed: Record<string, number> = {};
  for (const el of Array.from(root.querySelectorAll([...REPORTED_TAGS].join(",")))) {
    const tag = el.tagName.toLowerCase();
    removed[tag] = (removed[tag] ?? 0) + 1;
  }
  return removed;
}

function sanitizeImport(html: string) {
  return importPurify.sanitize(html, {
    ALLOWED_TAGS: [
      "p", "br", "h1", "h2", "h3", "h4", "h5", "h6", "strong", "b", "em", "i", "u",
      "s", "strike", "del", "code", "pre", "a", "ul", "ol", "li", "blockquote", "hr",
      "table", "thead", "tbody", "tfoot", "tr", "th", "td", "figure", "figcaption",
      "img", "div", "iframe",
    ],
    ALLOWED_ATTR: [
      "href", "alt", "title", "width", "height", "colspan", "rowspan", "start", "class",
      "src", "data-callout", "data-youtube-video", "data-import-svg", "data-import-src",
    ],
    // data: (base64) images కూడా మనమే చదువుతాం: URL check వద్దు
    ADD_URI_SAFE_ATTR: ["data-import-src", "data-import-svg"],
    // వేరే writer images (data-image-id) లాంటి మన data-* attributes బయటి HTML నుంచి రాకూడదు
    ALLOW_DATA_ATTR: false,
  });
}

/** Editor లో H2, H3 మాత్రమే */
function normalizeHeadings(body: HTMLElement) {
  for (const h of Array.from(body.querySelectorAll("h1, h4, h5, h6"))) {
    const next = body.ownerDocument.createElement(h.tagName === "H1" ? "h2" : "h3");
    next.append(...Array.from(h.childNodes));
    h.replaceWith(next);
  }
}

// ---------- images ----------

async function importImages(
  body: HTMLElement,
  svgs: string[],
  options: { localFiles: File[]; postId: string },
) {
  const doc = body.ownerDocument;
  const uploadKeys: string[] = [];
  const failedImages: ImportReport["failedImages"] = [];
  const byName = new Map(options.localFiles.map((f) => [f.name.toLowerCase(), f]));

  const images = Array.from(body.querySelectorAll("img"));
  for (const [index, img] of images.entries()) {
    const alt = img.getAttribute("alt") ?? "";
    const src = img.getAttribute("data-import-src") ?? "";
    const svgIndex = img.getAttribute("data-import-svg");
    const label = alt || shortSrc(src) || `Image ${index + 1}`;

    // figure + figcaption ఉంటే caption గా తీసుకుని, figure మొత్తాన్ని మార్చాలి
    const figure = img.closest("figure");
    const caption = figure?.querySelector("figcaption")?.textContent?.trim() ?? "";
    const parentP = img.parentElement?.tagName === "P" && img.parentElement.textContent?.trim() === ""
      ? img.parentElement
      : null;
    const target = figure ?? parentP ?? img;

    let file: File | null = null;
    let reason = "";
    if (index >= MAX_IMAGES) {
      reason = `Only ${MAX_IMAGES} images can be imported at once.`;
    } else {
      try {
        file =
          svgIndex !== null
            ? new File([svgs[Number(svgIndex)]], `drawing-${index + 1}.svg`, { type: "image/svg+xml" })
            : await fileFromSource(src, byName);
        if (!file.type.startsWith("image/")) throw new Error("That link isn't an image.");
        if (file.size > MAX_FILE_MB * 1024 * 1024)
          throw new Error(`Bigger than ${MAX_FILE_MB} MB.`);
      } catch (e) {
        file = null;
        reason = e instanceof Error ? e.message : "Couldn't read this image.";
      }
    }

    if (!file) {
      failedImages.push({ label, reason });
      // Writer కి కనిపించేలా: ఇక్కడ image ఉండాలి, Upload image తో పెట్టండి
      const note = doc.createElement("div");
      note.setAttribute("data-callout", "warning");
      const p = doc.createElement("p");
      p.textContent = `Image not imported: ${label}. ${reason}`;
      note.append(p);
      target.replaceWith(note);
      continue;
    }

    const key = registerUpload(file, options.postId);
    uploadKeys.push(key);
    const fig = doc.createElement("figure");
    fig.setAttribute("data-type", "image");
    const next = doc.createElement("img");
    next.setAttribute("data-upload-key", key);
    next.setAttribute("alt", alt);
    fig.append(next);
    if (caption) {
      const fc = doc.createElement("figcaption");
      fc.textContent = caption;
      fig.append(fc);
    }
    target.replaceWith(fig);
  }

  return { uploadKeys, failedImages };
}

async function fileFromSource(src: string, byName: Map<string, File>): Promise<File> {
  if (!src) throw new Error("The image has no source.");

  if (src.startsWith("data:image/")) {
    const blob = await (await fetch(src)).blob();
    return new File([blob], `pasted.${blob.type.split("/")[1] ?? "img"}`, { type: blob.type });
  }

  if (/^https?:\/\//i.test(src)) {
    let response: Response;
    try {
      response = await fetch(src, { mode: "cors", credentials: "omit" });
    } catch {
      throw new Error(
        "The other site doesn't allow downloading it. Save the image and add it with Upload image.",
      );
    }
    if (!response.ok) throw new Error(`The link returned an error (${response.status}).`);
    const blob = await response.blob();
    return new File([blob], fileNameOf(src), { type: blob.type });
  }

  // Local path: images/photo.png, ./a.jpg, file:///…/a.jpg → ఎంచుకున్న files లో అదే పేరు
  const local = byName.get(fileNameOf(src).toLowerCase());
  if (local) return local;
  throw new Error(`Choose "${fileNameOf(src)}" under "Images used in this post" and import again.`);
}

function fileNameOf(src: string) {
  const clean = src.split(/[?#]/)[0];
  try {
    return decodeURIComponent(clean.split("/").pop() || "image");
  } catch {
    return clean.split("/").pop() || "image";
  }
}

function shortSrc(src: string) {
  if (!src || src.startsWith("data:")) return "";
  return fileNameOf(src);
}

// ---------- AI prompt ----------

export const AI_PROMPT = `Write the blog post as clean HTML for the WeAtBlog editor.

Rules:
- Start with one <h1> for the title. Use <h2> for sections and <h3> for sub-sections.
- Use only: <p>, <h1>, <h2>, <h3>, <strong>, <em>, <u>, <s>, <a href>, <ul>, <ol>, <li>,
  <blockquote>, <pre><code>, <code>, <hr>, <table> with <thead>/<tbody>/<tr>/<th>/<td>.
- Callout boxes: <div data-callout="info|success|warning|danger"><p>…</p></div>
- YouTube: <iframe src="https://www.youtube.com/embed/VIDEO_ID"></iframe>
- Images: <figure><img src="FILE_NAME.jpg" alt="short description"><figcaption>caption</figcaption></figure>
  (I will upload the image files myself; use the file names I give you.)
- Notes for me (not for readers) go in HTML comments: <!-- check this number -->
- No <style>, no <script>, no class or style attributes, no <html>/<head>/<body>.
`;
