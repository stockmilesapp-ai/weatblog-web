import { loadImageUrl } from "./images";

/** HTML లోని <img data-image-id> లకి Firestore నుంచి blob URL పెడుతుంది (reader Shadow DOM, code preview) */
export function fillImages(root: ParentNode) {
  for (const img of Array.from(root.querySelectorAll<HTMLImageElement>("img[data-image-id]"))) {
    const id = img.getAttribute("data-image-id");
    if (!id || img.dataset.filled === id) continue;
    img.dataset.filled = id;
    loadImageUrl(id).then(
      (url) => {
        img.src = url;
      },
      () => {
        img.alt = img.alt || "Image unavailable";
      },
    );
  }
}
