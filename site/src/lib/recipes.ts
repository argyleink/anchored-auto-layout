// Reads the CodePen-ready demos in examples/pens/* (plus the Bramus grid
// reflow) so the recipes gallery is the same source the pens are built from.
// The live previews themselves are generated into public/recipes-live/ by
// scripts/sync-css.mjs, linking the repo's own library CSS (never a copy
// inlined at some earlier build), so a recipe always runs the current library.
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import path from "node:path";

const repoRoot = path.resolve(process.cwd(), "..");
const pensDir = path.join(repoRoot, "examples", "pens");
const read = (p: string) => (existsSync(p) ? readFileSync(p, "utf8") : "");

export type Recipe = {
  slug: string;
  number: number;
  title: string;
  description: string;
  html: string;
  css: string;
  js: string;
  attrs: string[];
  pen: string; // pen.json payload for the CodePen prefill form
  hasThumb: boolean;
};

function cleanTitle(t: string) {
  return t
    .replace(/\s*[·(]\s*anchored-auto-layout\)?\s*$/i, "")
    .replace(/\s*with anchored-auto-layout\s*$/i, "")
    .replace(/\s*\(anchored-auto-layout\)\s*/i, "")
    .trim();
}

// A pen's first sentence is its summary, unless that sentence is too long to
// be a lede. These are written short instead of cut off with an ellipsis.
const summaries: Record<string, string> = {
  "06-argumentative-tooltip":
    'Click to cycle the requested side, or drag the button into a corner: data-⚓️-try="flip-all" lets the browser overrule the request, and @container anchored(fallback) queries report asked vs. got.',
  "14-ios-profile-proportional":
    "A UIKit-style profile screen built from Auto Layout constraints written as data-⚓️-* attributes, with proportional widths from sync-width and --⚓️-mult-x.",
  "15-ios-form-keyboard":
    'A UIKit-style sign-up form built as a constraint chain, with the primary button anchored data-⚓️-side="above" a simulated keyboardLayoutGuide so it rides the keyboard up.',
  "16-ios-adaptive-dashboard":
    "A Health-style summary built like a UIKit screen, with widget cards that go from one column to two by swapping one data-⚓️-side value and their width multipliers.",
};

function firstSentence(d: string) {
  const s = d.split(/(?<=[.!?])\s+/)[0];
  return s.length > 220 ? s.slice(0, 217) + "…" : s;
}

const thumbsDir = path.join(process.cwd(), "public", "recipes-thumbs");
const usedAttrs = (...srcs: string[]) => {
  const used = new Set<string>();
  for (const src of srcs) for (const m of src.matchAll(/data-⚓️-([a-z]+(?:-[a-z]+)*)/g)) used.add(m[1]);
  return [...used].sort();
};

const pens: Recipe[] = readdirSync(pensDir)
  .filter((d) => statSync(path.join(pensDir, d)).isDirectory())
  .sort()
  .map((slug) => {
    const dir = path.join(pensDir, slug);
    const meta = JSON.parse(read(path.join(dir, "meta.json")) || "{}");
    const html = read(path.join(dir, "index.html"));
    const css = read(path.join(dir, "style.css"));
    const js = read(path.join(dir, "script.js"));
    const used = new Set<string>();
    for (const src of [html, js]) {
      for (const m of src.matchAll(/data-⚓️-([a-z]+(?:-[a-z]+)*)/g)) used.add(m[1]);
    }
    return {
      slug,
      number: Number(slug.split("-")[0]),
      title: cleanTitle(meta.title ?? slug),
      description: meta.description ?? "",
      summary: summaries[slug] ?? firstSentence(meta.description ?? ""),
      html,
      css,
      js,
      attrs: [...used].sort(),
      pen: read(path.join(dir, "pen.json")),
      hasThumb: existsSync(path.join(thumbsDir, `${slug}.jpg`)),
    } as Recipe & { summary: string };
  });

// The Bramus grid reflow predates the pens folder: a full standalone page
// whose pen markup sits between <!-- pen:html:start/end --> markers.
const bramusDir = path.join(repoRoot, "examples", "bramus-grid-reflow");
const bramusPen = JSON.parse(read(path.join(bramusDir, "pen.json")) || "{}");
const bramusHtml = (read(path.join(bramusDir, "index.html")).split("<!-- pen:html:start -->")[1] ?? "").split("<!-- pen:html:end -->")[0].trim();
const bramus = {
  slug: "bramus-grid-reflow",
  number: pens.length + 1,
  title: "Animated grid reflow (after Bramus)",
  description: bramusPen.description ?? "",
  summary: firstSentence(bramusPen.description ?? ""),
  html: bramusHtml,
  css: read(path.join(bramusDir, "demo.css")),
  js: "",
  attrs: usedAttrs(bramusHtml),
  pen: read(path.join(bramusDir, "pen.json")),
  hasThumb: existsSync(path.join(thumbsDir, "bramus-grid-reflow.jpg")),
} as Recipe & { summary: string };

export const recipes: (Recipe & { summary: string })[] = [...(pens as (Recipe & { summary: string })[]), bramus];

export type RecipeWithSummary = Recipe & { summary: string };
