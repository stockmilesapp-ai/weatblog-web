import { Node } from "@tiptap/core";

// Callout: రంగు box లో ముఖ్యమైన మాట.
//   <div data-callout="info"><p>…</p></div>
// లోపల paragraphs, lists, headings అన్నీ రావచ్చు.

export const CALLOUT_TYPES = ["info", "success", "warning", "danger"] as const;
export type CalloutType = (typeof CALLOUT_TYPES)[number];

export const isCalloutType = (value: unknown): value is CalloutType =>
  CALLOUT_TYPES.includes(value as CalloutType);

export const Callout = Node.create({
  name: "callout",
  group: "block",
  content: "block+",
  defining: true,

  addAttributes() {
    return {
      type: {
        default: "info",
        parseHTML: (el) => {
          const type = el.getAttribute("data-callout");
          return isCalloutType(type) ? type : "info";
        },
        renderHTML: (attrs) => ({ "data-callout": attrs.type }),
      },
    };
  },

  parseHTML() {
    return [{ tag: "div[data-callout]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", HTMLAttributes, 0];
  },
});
