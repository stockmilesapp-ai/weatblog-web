import DOMPurify from "dompurify";

// Comment HTML: save చేసే ముందు, చూపించే ముందు రెండుసార్లూ ఇదే.
// అనుమతి: p, br, strong, em, ul, ol, li, a (https, 3 వరకు), span data-color (6 రంగులు).

export const COMMENT_COLORS = ["red", "saffron", "green", "blue", "purple", "soil"] as const;
export type CommentColor = (typeof COMMENT_COLORS)[number];
export const MAX_COMMENT_LINKS = 3;

const purify = DOMPurify(window);
let links = 0;

purify.addHook("afterSanitizeAttributes", (node) => {
  const el = node as Element;
  if (el.tagName === "A") {
    const href = el.getAttribute("href") ?? "";
    if (!/^https:\/\/[^\s]+$/i.test(href) || ++links > MAX_COMMENT_LINKS) {
      // Link కాకుండా text మాత్రమే
      el.replaceWith(...Array.from(el.childNodes));
      return;
    }
    el.setAttribute("target", "_blank");
    el.setAttribute("rel", "nofollow ugc noopener noreferrer");
  }
  if (el.tagName === "SPAN") {
    const color = el.getAttribute("data-color");
    if (!color || !(COMMENT_COLORS as readonly string[]).includes(color)) el.removeAttribute("data-color");
  }
});

export function sanitizeComment(html: string) {
  links = 0;
  return purify.sanitize(html, {
    ALLOWED_TAGS: ["p", "br", "strong", "em", "ul", "ol", "li", "a", "span"],
    ALLOWED_ATTR: ["href", "data-color", "target", "rel"],
    ALLOW_DATA_ATTR: false,
  });
}

/** Editor ఖాళీగా ఉందా (spaces, ఖాళీ paragraphs మాత్రమే) */
export function isEmptyComment(html: string) {
  const text = new DOMParser().parseFromString(html, "text/html").body.textContent ?? "";
  return !text.trim();
}
