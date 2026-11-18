// The site's /llms.txt, /llms-full.txt and the markdown twins of the docs
// pages. Everything here is generated from the repo's own files at build time
// (llms.txt, SPEC.md, anchored-auto-layout.css via lib/reference, the
// examples/ pens via lib/recipes), so none of it can drift from what ships.
// The only hand-written content is the copy-paste examples below, and
// scripts/check-llms.mjs renders each of those against the real library in
// Chromium and fails the build check if an attribute name, a value or the
// geometry is wrong.
import { readRoot } from "./markdown";
import { docsNav } from "./nav";
import { recipes, type RecipeWithSummary } from "./recipes";
import { sections, customProperties, type Attr } from "./reference";

/** Repo files read with CRLF line endings on Windows checkouts; normalize. */
export const readRootText = (f: string) => readRoot(f).replace(/\r\n?/g, "\n");

/** "/docs/concepts/" -> "/docs/concepts.md", "/docs/" -> "/docs.md" */
export const markdownHref = (path: string) => path.replace(/\/$/, "") + ".md";

const pages = docsNav
  .flatMap((g) => g.items)
  .filter((i) => i.href !== "/recipes/" && i.href !== "/llms/" && i.href !== "/playground/");

// --⚓️-tx/--⚓️-ty are set by data-⚓️-tween itself; authoring them fights it.
const internalProp = (n: string) => n === "--⚓️-tx" || n === "--⚓️-ty";

/** The one SPEC.md section, by its "## " heading, without the heading. */
export const specSection = (heading: string) => {
  const spec = readRootText("SPEC.md");
  const start = spec.indexOf(`\n## ${heading}\n`);
  if (start < 0) throw new Error(`SPEC.md has no "## ${heading}" section`);
  const body = spec.slice(start + heading.length + 5);
  const end = body.search(/\n## /);
  return (end < 0 ? body : body.slice(0, end)).trim();
};

// ---------------------------------------------------------------- attributes

const takesName = (a: Attr) =>
  a.forms.some((f) => f.kind === "presence" && f.rules.some((r) => r.decls.some((d) => d.includes(`attr(${a.full}`))));

/** How to write an attribute, every accepted form: `data-⚓️-below` | `data-⚓️-below="--name"`. */
function usage(a: Attr) {
  const out: string[] = [];
  const values = a.forms.filter((f) => f.kind === "value").map((f) => f.value!);
  if (takesName(a)) out.push(`\`${a.full}="--name"\``);
  else if (a.forms.some((f) => f.kind === "boolean" || f.kind === "presence")) out.push(`\`${a.full}\``);
  if (a.forms.some((f) => f.kind === "named")) out.push(`\`${a.full}="--name"\``);
  if (values.length) out.push(`\`${a.full}="${values.join(" | ")}"\``);
  return [...new Set(out)].join(" or ");
}

/** One line per attribute (plus one per value), every attribute the CSS defines. */
export const attributeCheatSheet = () =>
  sections
    .map((s) => {
      const lines = s.attrs.map((a) => {
        const values = a.forms
          .filter((f) => f.kind === "value" && a.valueNotes[f.value!])
          .map((f) => `  - \`${f.value}\`: ${a.valueNotes[f.value!]}`);
        return [`- ${usage(a)}: ${a.description}`, ...values].join("\n");
      });
      return `### ${s.title}\n\n${lines.join("\n")}`;
    })
    .join("\n\n");

const propsList = () =>
  customProperties
    .filter((p) => !internalProp(p.name))
    .map((p) => `- \`${p.name}\` (default \`${p.fallback}\`)`)
    .join("\n");

// ------------------------------------------------------------------ examples

/** Copy-paste starting points. Verified in Chromium by scripts/check-llms.mjs. */
export const examples = [
  {
    title: "Popover menu below its button, flips above when there's no room below",
    html: `<button popovertarget="menu" data-⚓️-name="--menu-btn">Options</button>

<div id="menu" popover
     data-⚓️-to="--menu-btn"
     data-⚓️-below
     data-⚓️-align-leading
     data-⚓️-try="flip-y">
  <a href="#">Edit</a>
  <a href="#">Share</a>
</div>`,
  },
  {
    title: "Tooltip centered above its anchor, flips below near the top of the viewport",
    html: `<button data-⚓️-name="--save" popovertarget="save-tip" popovertargetaction="toggle">Save</button>

<p id="save-tip" popover="hint"
   data-⚓️-to="--save"
   data-⚓️-above
   data-⚓️-align-x="center"
   data-⚓️-try="flip-y">Saves a draft</p>`,
  },
  {
    title: "Dropdown as wide as its field, with an 8px gap",
    html: `<input data-⚓️-name="--search" placeholder="Search">

<ul popover id="results"
    data-⚓️-to="--search"
    data-⚓️-below
    data-⚓️-align-leading
    data-⚓️-sync-width
    style="margin-block-start: 8px">
  <li>First result</li>
</ul>`,
  },
  {
    title: "Page shell: header pinned to the top, sidebar hanging before main (no grid, no JS)",
    html: `<body data-⚓️-root>
  <header data-⚓️-pin-top data-⚓️-pin-x>…</header>
  <main data-⚓️-name="--page">…</main>
  <nav data-⚓️-before="--page" data-⚓️-stretch-y="--page">…</nav>
</body>`,
  },
];

const examplesMd = () =>
  examples.map((e) => `### ${e.title}\n\n\`\`\`html\n${e.html}\n\`\`\``).join("\n\n");

// -------------------------------------------------------------------- llms.txt

const site = `## Attributes

Every \`data-⚓️-*\` attribute, generated from anchored-auto-layout.css (descriptions from the editor data). An absent attribute does nothing; there are no other defaults unless a value says so. \`--name\` is any dashed-ident naming an anchor with \`data-⚓️-name\`. The bare form of a positioning attribute (\`data-⚓️-below\`) uses the anchor \`data-⚓️-to\` names on the same element; \`data-⚓️-below="--name"\` targets another anchor directly. Exact CSS per form: [/llms-full.txt](/llms-full.txt).

${attributeCheatSheet()}

### Custom properties

Set them inline or in your CSS on the target.

${propsList()}

## Browser support

${specSection("Browser Support").split("\n\nPer feature")[0].replace(`marked "no" below`, `marked "no" in the per-feature table`)}

Full per-feature table: [/docs/browser-support.md](/docs/browser-support.md).

## Examples

Each one is the whole markup: link the library and it lays out with no JavaScript. The docsite's test suite renders every example here against the library in Chromium and forces the \`flip-y\` ones against the viewport edge to check they flip.

${examplesMd()}

Writing your own:

- A gap between target and anchor is an ordinary margin on the target (\`margin-block-start\` below, \`margin-block-end\` above); fallbacks flip it with the target.
- The library positions; it doesn't open anything. \`popovertarget\` works on \`<button>\` only, so a popover anchored to an \`<input>\` or a link is opened with \`showPopover()\` (or CSS \`:focus-within\`/\`:hover\` on a non-popover target).
- \`data-⚓️-visibility="visible"\` (hide a target once its anchor scrolls out of view) is the browser default for anchored elements; set it anyway when you rely on it.

## On this site

- [/llms-full.txt](/llms-full.txt): this file, SPEC.md, and the attribute reference generated from the CSS (every attribute, every value, the exact declarations it applies) as one plain-text file. Fetch this one if you can only fetch one.
- [/SPEC.md](/SPEC.md): SPEC.md as raw markdown (rendered at [/docs/spec/](/docs/spec/)).
- [/anchored-auto-layout.css](/anchored-auto-layout.css): The library, the same file the npm package ships.
- [/anchored-auto-layout.html-data.json](/anchored-auto-layout.html-data.json): Every \`data-⚓️-*\` attribute with a description and its value suggestions, in VS Code's HTML custom data format.

## Docs pages

Every docs page has a markdown twin at the same path with \`.md\` (\`/docs/concepts/\` → \`/docs/concepts.md\`), linked from its \`<link rel="alternate" type="text/markdown">\`.

${pages.map((p) => `- [${p.label}](${markdownHref(p.href)})`).join("\n")}

## Recipes

Each link is the recipe as markdown: what it shows, which attributes it uses, and its complete HTML, CSS and JS. The runnable page is at \`/recipes-live/<slug>/\`.

${recipes.map((r) => `- [${r.title}](/recipes/${r.slug}.md): ${r.summary}`).join("\n")}`;

export const siteLlms = () => `${readRootText("llms.txt").trim()}\n\n${site}\n`;

// ------------------------------------------------------------ llms-full.txt

/** The attribute reference with the exact declarations each form applies. */
export const referenceMarkdown = () =>
  sections
    .map((s) => {
      const attrs = s.attrs
        .map((a) => {
          const forms = a.forms
            .filter((f) => f.rules.some((r) => !r.combined))
            .map((f) => {
              const rules = f.rules
                .filter((r) => !r.combined)
                .map((r) => `${r.context ? r.context + " " : ""}${r.selector} { ${r.decls.join("; ")} }`)
                .join("\n    ");
              const note = f.value && a.valueNotes[f.value] ? ` — ${a.valueNotes[f.value]}` : "";
              return `  - ${f.example}${note}\n    ${rules}`;
            })
            .join("\n");
          return `### ${a.full}\n\nUsage: ${usage(a)}\n\n${a.description}\n\n${forms}`;
        })
        .join("\n\n");
      return `## ${s.number}. ${s.title}\n\n${attrs}`;
    })
    .join("\n\n") +
  "\n\n## Custom properties\n\n" +
  customProperties
    .map((p) => `- ${p.name} (default ${p.fallback})${internalProp(p.name) ? " — internal, set by data-⚓️-tween; don't author it" : ""}`)
    .join("\n");

export const siteLlmsFull = () =>
  [
    siteLlms().trim(),
    "---\n\n# SPEC.md\n\n" + readRootText("SPEC.md").replace(/^# .*\n/, "").trim(),
    "---\n\n# Attribute reference (generated from anchored-auto-layout.css)\n\n" + referenceMarkdown(),
  ].join("\n\n") + "\n";

// --------------------------------------------------- markdown twins (data)

const fence = (lang: string, code: string) => {
  const ticks = code.includes("```") ? "````" : "```";
  return `${ticks}${lang}\n${code.trim()}\n${ticks}`;
};

export const recipeMarkdown = (r: RecipeWithSummary) =>
  [
    `# ${r.title}`,
    `> ${r.summary}`,
    r.description && r.description !== r.summary ? r.description : "",
    `Attributes used: ${r.attrs.map((a) => `\`data-⚓️-${a}\``).join(", ")}`,
    `Runnable page: [/recipes-live/${r.slug}/](/recipes-live/${r.slug}/) (links \`/anchored-auto-layout.css\`). Annotated page: [/recipes/${r.slug}/](/recipes/${r.slug}/).`,
    "## HTML",
    fence("html", r.html),
    "## CSS",
    fence("css", r.css),
    ...(r.js.trim() ? ["## JS", fence("js", r.js)] : []),
  ]
    .filter(Boolean)
    .join("\n\n") + "\n";

export const recipesIndexMarkdown = () =>
  `# Recipes\n\n> ${recipes.length} complete Anchored Auto Layout demos. Each link is the recipe as markdown with its full source.\n\n` +
  recipes.map((r) => `- [${r.title}](/recipes/${r.slug}.md): ${r.summary}`).join("\n") +
  "\n";

export const referencePageMarkdown = () =>
  `# Attributes\n\n> Every \`data-⚓️-*\` attribute in anchored-auto-layout.css, its accepted forms and the exact declarations each applies. Generated from the CSS and the editor data on every build.\n\n${referenceMarkdown()}\n`;
