import { useEffect, useRef } from "react";
import { fillImages } from "@/features/images/fillImages";
import { wireLangSwitch } from "@/features/posts/langSwitch";
import { runnableScript, runPostScript } from "@/features/posts/postScript";
import { scrollToHash, wireAnchorLinks } from "@/features/posts/postAnchors";
import { safeCss, sanitizeCustomBody } from "@/features/code-editor/customHtml";

// Code mode post: writer design (Tailwind CSS) ని Shadow DOM లో.
// Post CSS బయటికి రాదు (మన header, theme సురక్షితం), మన CSS లోపలికి వెళ్ళదు.
// html మళ్ళీ sanitize, css మళ్ళీ safeCss. Post script (ఉంటే) shadow root మీద ఒకసారి run.
// data-lang switch: script లేని పాత posts కోసం మాత్రమే (Soil Testing post దీన్ని వాడుతోంది).

const PROPERTY_RULE = /@property\s+(--[\w-]+)\s*\{[^}]*\}/g;

/**
 * Tailwind v4 shadows, gradients కి @property కావాలి. Shadow DOM లో @property పనిచేయదు,
 * కానీ document లో ఒకసారి register చేస్తే అన్ని shadow roots కీ వర్తిస్తుంది.
 */
function hoistProperties(css: string) {
  let style = document.getElementById("post-css-properties") as HTMLStyleElement | null;
  if (!style) {
    style = document.createElement("style");
    style.id = "post-css-properties";
    document.head.append(style);
  }
  const known = new Set(style.textContent?.match(/--[\w-]+(?=\s*\{)/g) ?? []);
  const added: string[] = [];
  for (const match of css.matchAll(PROPERTY_RULE)) {
    if (!known.has(match[1])) {
      known.add(match[1]);
      added.push(match[0]);
    }
  }
  if (added.length) style.append(added.join("\n"));
  return css.replace(PROPERTY_RULE, "");
}

export function CustomHtmlView({ html, css, script = "" }: { html: string; css: string; script?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const root = host.shadowRoot ?? host.attachShadow({ mode: "open" });
    const rest = hoistProperties(safeCss(css));
    root.innerHTML = `<style>:host{display:block}${rest}</style>${sanitizeCustomBody(html)}`;
    fillImages(root);
    const unwireLang = runnableScript(script) ? () => {} : wireLangSwitch(root);
    const unwireAnchors = wireAnchorLinks(root);
    runPostScript(script, root);
    scrollToHash(root);
    return () => {
      unwireLang();
      unwireAnchors();
    };
  }, [html, css, script]);

  return <div ref={hostRef} />;
}
