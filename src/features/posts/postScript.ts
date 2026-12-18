// Code post సొంత JavaScript: post DOM లోపలికి వచ్చిన వెంటనే ఒకసారి run.
//
// Post script నియమం (Copy AI prompt లో ఉంది):
//   const root = window.weatPostRoot ?? document;
//   const app = root.getElementById("p-20261218");   // post మొత్తాన్ని చుట్టే unique id div
//   app.addEventListener("click", …);                 // document / window మీద listeners వద్దు
//
// weatPostRoot = reader లో post ShadowRoot, Studio preview లో iframe document.
// Script run అయ్యే సమయంలోనే set అవుతుంది, కాబట్టి script మొదటి line లోనే చదవాలి.
// ఈ నియమం (weatPostRoot) వాడని పాత scripts run కావు.

type PostRoot = Document | ShadowRoot;
type PostWindow = Window & { weatPostRoot?: PostRoot };

export function runnableScript(script: string) {
  return script.includes("weatPostRoot") ? script : "";
}

export function runPostScript(script: string, root: PostRoot, win: Window = window) {
  const code = runnableScript(script);
  if (!code) return;
  const w = win as PostWindow;
  const el = win.document.createElement("script");
  // Function లోపల: మళ్ళీ run అయినా (preview) const/let పేర్లు ఢీకొనవు, globals పాడవ్వవు
  el.textContent = `(function () {\ntry {\n${code}\n} catch (error) { console.error("[post script]", error); }\n})();`;
  w.weatPostRoot = root;
  try {
    win.document.head.append(el); // inline script వెంటనే (synchronous) run అవుతుంది
  } finally {
    el.remove();
    delete w.weatPostRoot;
  }
}
