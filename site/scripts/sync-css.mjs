// Runs before dev/build. Copies the things the site must never hold a stale
// copy of from the repo root into public/:
//   - anchored-auto-layout.css  (the docsite dogfoods the real library)
//   - SPEC.md                   (raw markdown at /SPEC.md, which llms.txt links)
//   - anchored-auto-layout.html-data.json (editor data, linked from /llms.txt)
//   - every examples/ demo as a live page at /recipes-live/<slug>/, linking
//     /anchored-auto-layout.css instead of the copy build-pens.mjs inlines,
//     so recipes always run the current library.
// Everything written here is gitignored (see site/.gitignore).
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const scriptsDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptsDir, "..", "..");
const pub = path.join(repoRoot, "site", "public");

copyFileSync(path.join(repoRoot, "anchored-auto-layout.css"), path.join(pub, "anchored-auto-layout.css"));
copyFileSync(path.join(repoRoot, "SPEC.md"), path.join(pub, "SPEC.md"));
copyFileSync(path.join(repoRoot, "anchored-auto-layout.html-data.json"), path.join(pub, "anchored-auto-layout.html-data.json"));
// /llms.txt is generated now (src/pages/llms.txt.ts appends a map of the
// site); drop the copy older syncs left so it can't shadow the route.
rmSync(path.join(pub, "llms.txt"), { force: true });

const live = path.join(pub, "recipes-live");
rmSync(live, { recursive: true, force: true });

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const page = ({ title, html, css, js }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<link rel="stylesheet" href="/anchored-auto-layout.css">
<style>
${css}
</style>
</head>
<body>
${html}
${js ? `<script>\n${js}\n</script>` : ""}
</body>
</html>
`;

const pens = path.join(repoRoot, "examples", "pens");
let count = 0;
for (const slug of readdirSync(pens)) {
  const dir = path.join(pens, slug);
  if (!statSync(dir).isDirectory()) continue;
  const read = (f) => (existsSync(path.join(dir, f)) ? readFileSync(path.join(dir, f), "utf8") : "");
  const meta = JSON.parse(read("meta.json") || "{}");
  mkdirSync(path.join(live, slug), { recursive: true });
  writeFileSync(
    path.join(live, slug, "index.html"),
    page({ title: meta.title ?? slug, html: read("index.html"), css: read("style.css"), js: read("script.js") }),
  );
  count++;
}

// The Bramus grid reflow is a full standalone page; rewrite its stylesheet
// links to the site's copies.
const bramus = path.join(repoRoot, "examples", "bramus-grid-reflow");
mkdirSync(path.join(live, "bramus-grid-reflow"), { recursive: true });
writeFileSync(
  path.join(live, "bramus-grid-reflow", "index.html"),
  readFileSync(path.join(bramus, "index.html"), "utf8").replace("../../anchored-auto-layout.css", "/anchored-auto-layout.css"),
);
copyFileSync(path.join(bramus, "demo.css"), path.join(live, "bramus-grid-reflow", "demo.css"));
count++;

console.log(`[sync] library css, SPEC.md, html-data, ${count} live recipes`);
