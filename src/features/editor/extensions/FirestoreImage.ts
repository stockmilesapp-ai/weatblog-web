import { mergeAttributes, Node } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { ImageNodeView } from "../components/ImageNodeView";
import { IMAGE_NODE } from "../imageUploads";

// Save అయ్యే HTML:
//   <figure data-type="image">
//     <img data-image-id="abc" alt="…" width="1600" height="900">
//     <figcaption>…</figcaption>          ← caption ఉంటేనే
//   </figure>
// src ఎప్పుడూ ఉండదు: bytes Firestore లో (images/{id}), id నుంచి blob URL చూపించేటప్పుడే.

function imgOf(el: HTMLElement) {
  return el.tagName === "IMG" ? el : el.querySelector("img");
}

function toNumber(value: string | null | undefined) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export const FirestoreImage = Node.create({
  name: IMAGE_NODE,
  group: "block",
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      imageId: {
        default: null,
        parseHTML: (el) => imgOf(el)?.getAttribute("data-image-id") ?? null,
        renderHTML: (attrs) =>
          attrs.imageId
            ? { "data-image-id": attrs.imageId }
            : // ఇంకా upload అవుతోంది: save logic దీన్ని చూసి ఆగాలి
              { "data-image-pending": "" },
      },
      alt: {
        default: "",
        parseHTML: (el) => imgOf(el)?.getAttribute("alt") ?? "",
        renderHTML: (attrs) => ({ alt: attrs.alt ?? "" }),
      },
      width: {
        default: null,
        parseHTML: (el) => toNumber(imgOf(el)?.getAttribute("width")),
        renderHTML: (attrs) => (attrs.width ? { width: attrs.width } : {}),
      },
      height: {
        default: null,
        parseHTML: (el) => toNumber(imgOf(el)?.getAttribute("height")),
        renderHTML: (attrs) => (attrs.height ? { height: attrs.height } : {}),
      },
      // figcaption గా విడిగా render: img attribute కాదు
      caption: {
        default: "",
        parseHTML: (el) => el.querySelector("figcaption")?.textContent ?? "",
        rendered: false,
      },
      // Editor లో మాత్రమే: HTML లోకి వెళ్ళవు
      // Import: <img data-upload-key> → ఇంకా upload కావాల్సిన image
      uploadKey: {
        default: null,
        rendered: false,
        parseHTML: (el) => imgOf(el)?.getAttribute("data-upload-key") ?? null,
      },
      status: {
        default: null, // "uploading" | "error" | null
        rendered: false,
        parseHTML: (el) =>
          imgOf(el)?.hasAttribute("data-upload-key") ? "uploading" : null,
      },
      error: { default: null, rendered: false },
    };
  },

  parseHTML() {
    const hasImage = (el: HTMLElement) =>
      imgOf(el)?.matches("[data-image-id], [data-upload-key]") ? null : false;
    return [
      { tag: 'figure[data-type="image"]', getAttrs: hasImage },
      { tag: "img[data-image-id]" },
      { tag: "img[data-upload-key]" },
    ];
  },

  renderHTML({ node, HTMLAttributes }) {
    const img = ["img", mergeAttributes(HTMLAttributes)] as const;
    const caption = (node.attrs.caption as string).trim();
    return caption
      ? ["figure", { "data-type": "image" }, img, ["figcaption", {}, caption]]
      : ["figure", { "data-type": "image" }, img];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ImageNodeView);
  },
});
