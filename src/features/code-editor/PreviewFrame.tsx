import { useEffect, useRef, useState } from "react";
import { fillImages } from "@/features/images/fillImages";
import { wireLangSwitch } from "@/features/posts/langSwitch";
import { wireAnchorLinks } from "@/features/posts/postAnchors";

// Live preview: నిజమైన viewport (sm:, md: breakpoints సరిగ్గా పనిచేయాలి) కాబట్టి iframe.
// sandbox లో allow-scripts లేదు: post లో ఏ script ఉన్నా run కాదు.
// allow-same-origin: మనం DOM ని మార్చగలం (scroll పోకుండా), Firestore images blob URLs పనిచేస్తాయి.
const SKELETON = `<!doctype html><html><head><meta charset="utf-8"><base target="_blank">
<style id="post-css"></style>
<style>html,body{margin:0}[data-post-body]{min-height:100vh}</style></head><body></body></html>`;

const PREVIEW_WIDTHS = { mobile: 375, tablet: 768, full: null } as const;
export type PreviewWidth = keyof typeof PREVIEW_WIDTHS;

export function PreviewFrame({
  html,
  css,
  width,
}: {
  html: string;
  css: string;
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
    const unwireLang = wireLangSwitch(doc.body);
    const unwireAnchors = wireAnchorLinks(doc.body);
    return () => {
      unwireLang();
      unwireAnchors();
    };
  }, [html, css, loaded]);

  const px = PREVIEW_WIDTHS[width];

  return (
    <div className="flex h-full justify-center overflow-auto bg-line/40">
      <iframe
        ref={frameRef}
        title="Post preview"
        sandbox="allow-same-origin"
        srcDoc={SKELETON}
        onLoad={() => setLoaded(true)}
        className="h-full shrink-0 border-0 bg-white"
        style={{ width: px ? `${px}px` : "100%" }}
      />
    </div>
  );
}
