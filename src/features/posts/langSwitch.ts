// పాత Code posts (సొంత script లేనివి) కోసం language switch. కొత్త posts తమ script లోనే switch చేసుకుంటాయి.
// ఇప్పుడు Soil Testing post దీన్ని వాడుతోంది: ఆ post ని కొత్త prompt తో మళ్ళీ చేశాక ఈ file తీసేయొచ్చు.
//
// పాత పద్ధతి (JavaScript లేకుండా):
//   <button type="button" data-lang="en">EN</button>
//   <button type="button" data-lang="te">తెలుగు</button>
//   CSS: html[lang="te"] .en { display: none }  html:not([lang="te"]) .te { display: none }
//   Active button: aria-pressed:bg-soil aria-pressed:text-white (Tailwind)
//
// Click → [data-post-root] wrapper మీద lang మారుతుంది (html[lang] CSS దానికే match అవుతుంది),
// buttons కి aria-pressed. Reader ఎంచుకున్నది గుర్తుంటుంది; ?lang=te link తో కూడా తెరవొచ్చు.

import { ROOT_ATTR } from "@/features/code-editor/customHtml";

const STORAGE_KEY = "weatblog-post-lang";
export const LANG_CODE = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/;

function stored(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/** Buttons ఉంటే wire చేసి cleanup ఇస్తుంది */
export function wireLangSwitch(root: ParentNode & EventTarget): () => void {
  const postRoot = root.querySelector<HTMLElement>(`[${ROOT_ATTR}]`);
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>("button[data-lang]"));
  if (!postRoot || !buttons.length) return () => {};

  const langs = new Set(buttons.map((b) => b.dataset.lang!));

  const apply = (lang: string) => {
    postRoot.setAttribute("lang", lang);
    for (const b of buttons) b.setAttribute("aria-pressed", String(b.dataset.lang === lang));
  };

  // ?lang= link > reader ముందు ఎంచుకున్నది > writer <html lang> > మొదటి button
  const fromUrl = new URLSearchParams(window.location.search).get("lang");
  const initial = [fromUrl, stored(), postRoot.getAttribute("lang")].find(
    (l): l is string => !!l && langs.has(l),
  );
  apply(initial ?? buttons[0].dataset.lang!);

  const onClick = (event: Event) => {
    const button = (event.target as Element | null)?.closest?.("button[data-lang]");
    const lang = button?.getAttribute("data-lang");
    if (!lang || !langs.has(lang)) return;
    apply(lang);
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // private mode: గుర్తుంచుకోలేం, పర్వాలేదు
    }
  };
  root.addEventListener("click", onClick);
  return () => root.removeEventListener("click", onClick);
}
