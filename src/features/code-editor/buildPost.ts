import { finalCss, parseSource, type ParsedSource } from "./customHtml";
import { buildCss } from "./tailwindEngine";

export type BuiltPost = ParsedSource & { css: string };

/** Writer document → sanitize చేసిన body + ఆ post కి మాత్రమే Tailwind CSS (preview, save రెండింటికీ) */
export async function buildCustomPost(source: string): Promise<BuiltPost> {
  const parsed = parseSource(source);
  const css = finalCss(await buildCss(parsed.styles, parsed.html));
  return { ...parsed, css };
}
