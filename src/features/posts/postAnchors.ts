// Code post లోపలి "#section" links (index / table of contents).
//
// ఎందుకు: post Shadow DOM లో (reader) లేదా iframe లో (studio preview) ఉంటుంది.
// <a href="#truths"> నొక్కితే browser main page లో id="truths" వెతుకుతుంది, post లోపల కాదు,
// అందుకే scroll జరగదు. Preview iframe లో <base target="_blank"> వల్ల కొత్త tab కి వెళ్ళాలని చూస్తుంది.
// కాబట్టి click మనమే పట్టుకుని, post లోపలి element కి scroll చేస్తాం. Sticky header కి కూడా జాగా వదులుతాం.

/** Post లోపల id తో element (ShadowRoot, iframe body రెండింటికీ) */
function findById(root: ParentNode, id: string): HTMLElement | null {
  try {
    return root.querySelector<HTMLElement>(`#${CSS.escape(id)}`);
  } catch {
    return null;
  }
}

/** Sticky site header కింద దాగకుండా scroll. Iframe లో అయితే iframe window నే scroll */
export function scrollToPostTarget(target: HTMLElement, smooth = true) {
  const doc = target.ownerDocument;
  const win = doc.defaultView;
  if (!win) return;
  const header = doc === document ? document.querySelector<HTMLElement>("header.sticky") : null;
  const marginTop = parseFloat(win.getComputedStyle(target).scrollMarginTop) || 0;
  const offset = (header?.offsetHeight ?? 0) + Math.max(marginTop, 12);
  const top = target.getBoundingClientRect().top + win.scrollY - offset;
  const reduceMotion = win.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  win.scrollTo({ top, behavior: smooth && !reduceMotion ? "smooth" : "auto" });
}

/** "#id" links పనిచేసేలా click handler. Cleanup ఇస్తుంది */
export function wireAnchorLinks(root: ParentNode & EventTarget): () => void {
  const onClick = (event: Event) => {
    const e = event as MouseEvent;
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return;
    }
    const link = (e.target as Element | null)?.closest?.('a[href^="#"]');
    const href = link?.getAttribute("href");
    if (!href || href === "#") return;

    let id: string;
    try {
      id = decodeURIComponent(href.slice(1));
    } catch {
      return;
    }
    const target = findById(root, id);
    if (!target) return;

    e.preventDefault();
    scrollToPostTarget(target);
    // Reader page లో URL కి #id: ఆ section link ని share చేయొచ్చు (preview iframe లో కాదు)
    if (target.ownerDocument === document) {
      history.replaceState(history.state, "", `${location.pathname}${location.search}#${encodeURIComponent(id)}`);
    }
  };
  root.addEventListener("click", onClick);
  return () => root.removeEventListener("click", onClick);
}

/** /@veera/post#tech లాగా share చేసిన link తో తెరిస్తే ఆ section కి */
export function scrollToHash(root: ParentNode) {
  const raw = location.hash.slice(1);
  if (!raw) return;
  let id: string;
  try {
    id = decodeURIComponent(raw);
  } catch {
    return;
  }
  const target = findById(root, id);
  if (!target) return;
  // Post CSS (Tailwind), images, fonts తర్వాత load అవుతాయి, layout మారుతుంది.
  // అందుకే ~4 సెకన్ల వరకు page size మారిన ప్రతిసారీ మళ్ళీ scroll. Reader తానే scroll చేస్తే ఆపేస్తాం.
  const body = target.ownerDocument.body;
  const scroll = () => {
    if (target.isConnected) scrollToPostTarget(target, false);
  };
  const observer = new ResizeObserver(scroll);
  const stop = () => {
    observer.disconnect();
    window.removeEventListener("wheel", stop);
    window.removeEventListener("touchstart", stop);
    window.removeEventListener("keydown", stop);
  };
  window.addEventListener("wheel", stop, { passive: true });
  window.addEventListener("touchstart", stop, { passive: true });
  window.addEventListener("keydown", stop);
  observer.observe(body);
  scroll();
  setTimeout(stop, 4000);
}
