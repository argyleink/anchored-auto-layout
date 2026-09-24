// Builds CodePen prefill payloads for every examples/pens/<slug>/ demo.
// Each demo dir holds: index.html (body markup only), style.css, script.js (optional),
// meta.json ({title, description, tags}). The library CSS is inlined at the top of the
// CSS pane, since CodePen has no way to load it from a local file.
// Output: examples/pens/<slug>/pen.json, a standalone examples/pens/<slug>/preview.html,
// and examples/pens/index.html (a launcher: one button per demo POSTs to codepen.io/pen/define).
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pens = path.join(root, "examples/pens");
const lib = readFileSync(path.join(root, "anchored-auto-layout.css"), "utf8");
const read = (p) => (existsSync(p) ? readFileSync(p, "utf8") : "");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

const slugs = readdirSync(pens).filter((d) => !d.startsWith(".") && statSync(path.join(pens, d)).isDirectory()).sort();
const cards = [];
for (const slug of slugs) {
  const dir = path.join(pens, slug);
  const meta = JSON.parse(read(path.join(dir, "meta.json")) || "{}");
  const html = read(path.join(dir, "index.html"));
  const css = read(path.join(dir, "style.css"));
  const js = read(path.join(dir, "script.js"));
  const pen = {
    title: meta.title ?? slug,
    description: meta.description ?? "",
    html,
    css: `/* ===== anchored-auto-layout (library) ===== */\n${lib}\n/* ===== demo ===== */\n${css}`,
    js,
    editors: js ? "110" : "110",
    layout: "left",
    tags: meta.tags ?? "anchor-positioning,css",
  };
  writeFileSync(path.join(dir, "pen.json"), JSON.stringify(pen));
  writeFileSync(
    path.join(dir, "preview.html"),
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(pen.title)}</title><style>\n${pen.css}\n</style></head><body>\n${html}\n${js ? `<script>\n${js}\n</script>` : ""}</body></html>`,
  );
  cards.push({ slug, pen });
}
writeFileSync(
  path.join(pens, "index.html"),
  `<!doctype html><meta charset="utf-8"><title>anchored-auto-layout CodePens</title>
<style>body{font:16px system-ui;max-width:44rem;margin:2rem auto;padding:0 1rem}li{margin:.75rem 0}button{font:inherit;padding:.3rem .8rem;cursor:pointer}small{display:block;color:#555}</style>
<h1>anchored-auto-layout demos</h1>
<p>Each button opens the demo as a new pen on codepen.io (prefill API — nothing is saved until you hit Save). <em>Preview</em> is the same demo standalone.</p>
<ol>
${cards
  .map(
    ({ slug, pen }) =>
      `<li><form action="https://codepen.io/pen/define" method="POST" target="_blank" style="display:inline"><input type="hidden" name="data" value="${esc(JSON.stringify(pen))}"><button>${esc(pen.title)}</button></form> <a href="${slug}/preview.html">preview</a><small>${esc(pen.description)}</small></li>`,
  )
  .join("\n")}
</ol>`,
);
console.log(`built ${cards.length} pens`);
