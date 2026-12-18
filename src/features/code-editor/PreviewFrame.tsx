import { useEffect, useRef, useState } from "react";
import { fillImages } from "@/features/images/fillImages";
import { wireLangSwitch } from "@/features/posts/langSwitch";
import { runnableScript, runPostScript } from "@/features/posts/postScript";
import { wireAnchorLinks } from "@/features/posts/postAnchors";

// Live preview: నిజమైన viewport (sm:, md: breakpoints సరిగ్గా పనిచేయాలి) కాబట్టి iframe.
// allow-scripts: post script iframe window లోనే run (reader లో లాగే weatPostRoot తో).
// allow-same-origin: మనం DOM ని మార్చగలం (scroll పోకుండా), Firestore images blob URLs పనిచేస్తాయి.
// ఇది writer సొంత Studio: తన code తానే చూసుకుంటాడు.
const SKELETON = `<!doctype html><html><head><meta charset="utf-8"><base target="_blank">
<style id="post-css"></style>
<style>html,body{margin:0}[data-post-body]{min-height:100vh}</style></head><body></body></html>`;

const PREVIEW_WIDTHS = { mobile: 375, tablet: 768, full: null } as const;
export type PreviewWidth = keyof typeof PREVIEW_WIDTHS;

export function PreviewFrame({
  html,
  css,
  script,
  width,
}: {
  html: string;
  css: string;
  script: string;
  width: PreviewWidth;
}) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const doc = frameRef.current?.contentDocument;
    if (!loaded || !doc) return;
    const style = doc.getElementById("post-css");
    if (style) style.textContent = css;
    doc.body.innerHTML = html;
    fillImages(doc.body);
    const unwireLang = runnableScript(script) ? () => {} : wireLangSwitch(doc.body);
    const unwireAnchors = wireAnchorLinks(doc.body);
    const win = frameRef.current?.contentWindow;
    if (win) runPostScript(script, doc, win);
    return () => {
      unwireLang();
      unwireAnchors();
    };
  }, [html, css, script, loaded]);

  const px = PREVIEW_WIDTHS[width];

  return (
    <div className="flex h-full justify-center overflow-auto bg-line/40">
      <iframe
        ref={frameRef}
        title="Post preview"
        sandbox="allow-same-origin allow-scripts"
        srcDoc={SKELETON}
        onLoad={() => setLoaded(true)}
        className="h-full shrink-0 border-0 bg-white"
        style={{ width: px ? `${px}px` : "100%" }}
      />
    </div>
  );
}
