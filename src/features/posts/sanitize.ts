import DOMPurify from "dompurify";

// Reader page లో చూపించే ముందు post HTML ని శుభ్రం చేయడం.
// Rules HTML లోపలి విషయం check చేయలేవు: browser లో మార్చిన HTML కూడా ఇక్కడ ఆగాలి.
// Editor ఇచ్చే tags మాత్రమే allow; script, style, on* events, బయటి iframes అన్నీ పోతాయి.

export const YOUTUBE_EMBED =
  /^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]{6,20}(\?[\w=&%.-]*)?$/;

/** YouTube link (watch, youtu.be, embed, shorts) → video id */
export function youtubeId(url: string) {
  const match = url.match(
    /(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?(?:.*&)?v=|shorts\/)|youtu\.be\/)([\w-]{6,20})/,
  );
  return match?.[1] ?? null;
}

const purify = DOMPurify(window);

purify.addHook("afterSanitizeAttributes", (node) => {
  const el = node as Element;
  switch (el.tagName) {
    case "IFRAME": {
      // youtube-nocookie embeds మాత్రమే
      if (!YOUTUBE_EMBED.test(el.getAttribute("src") ?? "")) {
        el.remove();
        return;
      }
      el.setAttribute("loading", "lazy");
      el.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
      el.setAttribute(
        "allow",
        "accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen",
      );
      break;
    }
    case "IMG":
      // Images Firestore నుంచి మాత్రమే (data-image-id). బయటి src వద్దు
      el.removeAttribute("src");
      if (!el.getAttribute("data-image-id")) el.remove();
      break;
    case "A": {
      const href = el.getAttribute("href") ?? "";
      if (/^https?:\/\//i.test(href)) {
        el.setAttribute("target", "_blank");
        el.setAttribute("rel", "noopener noreferrer nofollow");
      }
      break;
    }
    case "CODE": {
      // Code block భాష మాత్రమే (language-js)
      const cls = el.getAttribute("class") ?? "";
      if (!/^language-[\w+#-]+$/.test(cls)) el.removeAttribute("class");
      break;
    }
    default:
      el.removeAttribute("class");
  }
});

export function sanitizePostHtml(html: string): string {
  return purify.sanitize(html, {
    ALLOWED_TAGS: [
      "p", "br", "h2", "h3", "strong", "em", "u", "s", "code", "pre", "a",
      "ul", "ol", "li", "blockquote", "hr",
      "table", "colgroup", "col", "thead", "tbody", "tr", "th", "td",
      "figure", "figcaption", "img", "div", "iframe",
    ],
    ALLOWED_ATTR: [
      "href", "alt", "width", "height", "start", "colspan", "rowspan", "class",
      "src", "allowfullscreen", "title",
      "data-image-id", "data-callout", "data-youtube-video", "data-type",
    ],
  });
}
