import { useMemo } from "react";
import parse, { Element, type DOMNode, type HTMLReactParserOptions } from "html-react-parser";
import { FirestoreImg } from "@/features/images/FirestoreImg";
import { sanitizePostHtml } from "./sanitize";

const toNumber = (value: string | undefined) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : undefined;
};

const options: HTMLReactParserOptions = {
  replace(node: DOMNode) {
    if (!(node instanceof Element)) return;

    // <img data-image-id> → Firestore నుంచి load అయ్యే image
    if (node.name === "img" && node.attribs["data-image-id"]) {
      return (
        <FirestoreImg
          id={node.attribs["data-image-id"]}
          alt={node.attribs.alt ?? ""}
          width={toNumber(node.attribs.width)}
          height={toNumber(node.attribs.height)}
          className="mx-auto block h-auto max-w-full rounded-lg"
        />
      );
    }
  },
};

/** Saved post HTML → React. ముందు sanitize, తర్వాత images మార్చడం */
export function PostHtml({ html }: { html: string }) {
  const content = useMemo(() => parse(sanitizePostHtml(html), options), [html]);
  return (
    <div className="post-body prose prose-lg prose-theme max-w-none [&_figcaption]:text-center [&_figure]:my-8">
      {content}
    </div>
  );
}
