// The site's /llms.txt: the repo's llms.txt (which ships in the npm package,
// so its links are package-relative) plus a section mapping this site, so an
// assistant that lands on /llms.txt can reach the full reference, the raw
// spec, the editor data and every recipe as a standalone HTML file.
// Used by /llms.txt, /llms/ and /llms-full.txt so all three agree.
import { readRoot } from "./markdown";
import { docsNav } from "./nav";
import { recipes } from "./recipes";

/** Repo files read with CRLF line endings on Windows checkouts; normalize. */
export const readRootText = (f: string) => readRoot(f).replace(/\r\n?/g, "\n");

const pages = docsNav
  .flatMap((g) => g.items)
  .filter((i) => i.href !== "/recipes/" && i.href !== "/llms/");

const site = `## On this site

- [/llms-full.txt](/llms-full.txt): llms.txt, SPEC.md, and the attribute reference generated from the CSS (every attribute, every value, the exact declarations it applies, and the custom properties) as one plain-text file. Fetch this one if you can only fetch one.
- [/SPEC.md](/SPEC.md): SPEC.md as raw markdown (rendered at [/docs/spec/](/docs/spec/)).
- [/anchored-auto-layout.css](/anchored-auto-layout.css): The library, the same file the npm package ships.
- [/anchored-auto-layout.html-data.json](/anchored-auto-layout.html-data.json): Every \`data-⚓️-*\` attribute with a description and its value suggestions, in VS Code's HTML custom data format.

## Docs pages

${pages.map((p) => `- [${p.label}](${p.href})`).join("\n")}

## Recipes

Each link is a complete standalone HTML page: the demo's markup, CSS and JS with the library linked from \`/anchored-auto-layout.css\`. Copy one whole as a working starting point. The annotated page for each is at \`/recipes/<slug>/\`.

${recipes.map((r) => `- [${r.title}](/recipes-live/${r.slug}/): ${r.summary}`).join("\n")}`;

export const siteLlms = () => `${readRootText("llms.txt").trim()}\n\n${site}\n`;
