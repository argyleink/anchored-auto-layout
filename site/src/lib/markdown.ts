// SPEC.md and llms.txt are rendered from the repo root at build time so the
// site never holds its own copy. Headings get stable ids for linking and TOC.
import { readFileSync } from "node:fs";
import path from "node:path";
import { Marked } from "marked";
import { slugify } from "./nav";

export const repoRoot = path.resolve(process.cwd(), "..");
export const readRoot = (f: string) => readFileSync(path.join(repoRoot, f), "utf8");

export function render(md: string) {
  const headings: { id: string; text: string; depth: 2 | 3 }[] = [];
  const marked = new Marked({
    renderer: {
      heading({ tokens, depth }) {
        const html = this.parser.parseInline(tokens);
        const id = slugify(html);
        if (depth === 2 || depth === 3) headings.push({ id, text: html.replace(/<[^>]+>/g, ""), depth });
        return `<h${depth} id="${id}">${html}</h${depth}>\n`;
      },
    },
  });
  const html = (marked.parse(md, { async: false }) as string)
    .replaceAll("<table>", '<div class="table-scroll"><table>')
    .replaceAll("</table>", "</table></div>");
  return { html, headings };
}

/** One "## Heading" section of a markdown file, heading excluded. */
export function section(md: string, heading: string) {
  const start = md.indexOf(`## ${heading}`);
  if (start < 0) return "";
  const rest = md.slice(start).split("\n").slice(1).join("\n");
  const end = rest.search(/^## /m);
  return end < 0 ? rest : rest.slice(0, end);
}
