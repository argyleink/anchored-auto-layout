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

function firstSentence(d: string) {
  const s = d.split(/(?<=[.!?])\s+/)[0];
  return s.length > 220 ? s.slice(0, 217) + "…" : s;
}

const thumbsDir = path.join(process.cwd(), "public", "recipes-thumbs");

export const recipes: Recipe[] = readdirSync(pensDir)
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
      summary: firstSentence(meta.description ?? ""),
      html,
      css,
      js,
      attrs: [...used].sort(),
      pen: read(path.join(dir, "pen.json")),
      hasThumb: existsSync(path.join(thumbsDir, `${slug}.png`)),
    } as Recipe & { summary: string };
  });

export type RecipeWithSummary = Recipe & { summary: string };
