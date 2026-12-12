import * as monaco from "./monacoLean";
import { loader } from "@monaco-editor/react";
import { emmetHTML } from "emmet-monaco-es";
import EditorWorker from "monaco-esm/editor/editor.worker.js?worker";
import HtmlWorker from "monaco-esm/language/html/html.worker.js?worker";
import CssWorker from "monaco-esm/language/css/css.worker.js?worker";
import { designSystemFor } from "./tailwindEngine";

// Monaco ని CDN నుంచి కాదు, మన bundle నుంచే: offline లోనూ పనిచేస్తుంది, బయటి script లేదు.
// ఈ file studio code editor chunk లో మాత్రమే load అవుతుంది.

self.MonacoEnvironment = {
  getWorker(_id: string, label: string) {
    if (label === "html" || label === "handlebars" || label === "razor") return new HtmlWorker();
    if (label === "css" || label === "scss" || label === "less") return new CssWorker();
    return new EditorWorker();
  },
};

loader.config({ monaco });

let ready = false;
// Autocomplete కి post లోని @theme (ఉదా: gold, paper రంగులు) కూడా కావాలి
let currentStyles = "";

export function setTailwindStyles(styles: string) {
  currentStyles = styles;
}

export function setupMonaco() {
  if (ready) return monaco;
  ready = true;

  // emmet పూర్తి monaco type అడుగుతుంది; మనం వాడే html భాగం lean లోనూ అదే
  emmetHTML(monaco as unknown as Parameters<typeof emmetHTML>[0], ["html"]);
  registerTailwind();
  return monaco;
}

// ---------- Tailwind IntelliSense (v4 design system నుంచి) ----------

const CLASS_ATTR = /\bclass(?:Name)?\s*=\s*["']([^"']*)$/;

function classContext(model: monaco.editor.ITextModel, position: monaco.Position) {
  const offset = model.getOffsetAt(position);
  const before = model.getValueInRange(
    monaco.Range.fromPositions(model.getPositionAt(Math.max(0, offset - 3000)), position),
  );
  const match = before.match(CLASS_ATTR);
  if (!match) return null;
  const token = match[1].split(/\s+/).pop() ?? "";
  return { token };
}

type ClassIndex = { names: string[] };
const indexes = new Map<string, Promise<ClassIndex>>();

function classIndex(styles: string) {
  let idx = indexes.get(styles);
  if (!idx) {
    idx = designSystemFor(styles).then((ds) => ({
      names: ds.getClassList().map(([name]) => name),
    }));
    if (indexes.size > 3) indexes.delete(indexes.keys().next().value!);
    indexes.set(styles, idx);
  }
  return idx;
}

async function cssFor(className: string) {
  const ds = await designSystemFor(currentStyles);
  return ds.candidatesToCss([className])[0];
}

function registerTailwind() {
  monaco.languages.registerCompletionItemProvider("html", {
    triggerCharacters: ['"', "'", " ", "-", ":"],
    async provideCompletionItems(model, position) {
      const ctx = classContext(model, position);
      if (!ctx) return { suggestions: [] };

      // sm:hover:bg-gold → variants "sm:hover:" + base "bg-gold"
      const cut = ctx.token.lastIndexOf(":") + 1;
      const variants = ctx.token.slice(0, cut);
      const base = ctx.token.slice(cut);
      const { names } = await classIndex(currentStyles);

      const range = new monaco.Range(
        position.lineNumber,
        position.column - ctx.token.length,
        position.lineNumber,
        position.column,
      );
      const matches = base
        ? names.filter((n) => n.startsWith(base)).slice(0, 400)
        : names.slice(0, 200);

      return {
        incomplete: true,
        suggestions: matches.map((name, i) => ({
          label: variants + name,
          kind: monaco.languages.CompletionItemKind.Constant,
          insertText: variants + name,
          filterText: variants + name,
          sortText: String(i).padStart(5, "0"),
          range,
        })),
      };
    },
    async resolveCompletionItem(item) {
      const label = typeof item.label === "string" ? item.label : item.label.label;
      const css = await cssFor(label);
      if (css) item.documentation = { value: "```css\n" + css + "\n```" };
      return item;
    },
  });

  // Class మీద mouse పెడితే దాని CSS
  monaco.languages.registerHoverProvider("html", {
    async provideHover(model, position) {
      const line = model.getLineContent(position.lineNumber);
      const left = line.slice(0, position.column - 1).match(/[^\s"']*$/)?.[0] ?? "";
      const right = line.slice(position.column - 1).match(/^[^\s"']*/)?.[0] ?? "";
      const word = left + right;
      if (!word) return null;
      const inClass = classContext(
        model,
        new monaco.Position(position.lineNumber, position.column - left.length),
      );
      if (!inClass) return null;
      const css = await cssFor(word);
      if (!css) return null;
      return {
        range: new monaco.Range(
          position.lineNumber,
          position.column - left.length,
          position.lineNumber,
          position.column + right.length,
        ),
        contents: [{ value: "```css\n" + css + "\n```" }],
      };
    },
  });
}
