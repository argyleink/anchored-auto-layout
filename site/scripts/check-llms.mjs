// `npm test` (after `npm run build`): checks what coding assistants get from
// this site, against the built dist/.
//   1. Every attribute SPEC.md names (bracket forms like pin-[top|bottom]
//      expanded) and every attribute in the editor data appears in both
//      /llms.txt and /llms-full.txt.
//   2. Every ```html example in /llms.txt uses only real attributes with real
//      values, and actually works: rendered with the library in Chromium, each
//      target touches its anchor on the stated side, and a data-⚓️-try="flip-y"
//      target takes the other side when its anchor sits at the viewport edge.
//   3. Every <link rel="alternate" type="text/markdown"> in the built pages
//      points at a markdown file that exists, starts with an h1 and has no
//      leftover HTML chrome outside code fences.
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const root = path.resolve(site, "..");
const dist = path.join(site, "dist");
const { chromium } = createRequire(path.join(root, "package.json"))("playwright");

const P = "data-⚓️-";
const read = (f) => readFileSync(f, "utf8").replace(/\r\n?/g, "\n");
const failures = [];
const fail = (m) => failures.push(m);
let checks = 0;
const ok = (cond, m) => { checks++; if (!cond) fail(m); };

if (!existsSync(path.join(dist, "llms.txt"))) {
  console.error("dist/llms.txt missing: run `npm run build` first");
  process.exit(1);
}
const llms = read(path.join(dist, "llms.txt"));
const full = read(path.join(dist, "llms-full.txt"));
const spec = read(path.join(root, "SPEC.md"));
const htmlData = JSON.parse(read(path.join(root, "anchored-auto-layout.html-data.json")));
const libCss = read(path.join(root, "anchored-auto-layout.css"));

// ---- 1. attribute coverage ---------------------------------------------
const specAttrs = new Set();
// pin-[top\|bottom] is a set of names; morph-from[="--anchor"] is an optional value.
for (const m of spec.matchAll(/data-⚓️-([a-z-]*)(?:\[([a-z|\\-]+)\])?/g)) {
  const [, base, alts] = m;
  if (alts) for (const alt of alts.split(/\\?\|/)) specAttrs.add(P + base + alt);
  else if (base && !base.endsWith("-")) specAttrs.add(P + base);
}
const known = new Map(htmlData.globalAttributes.map((a) => [a.name, a]));
const mentions = (text, name) => new RegExp(`${name}(?![a-z-])`).test(text);
// data-⚓️-x is SPEC's placeholder in the attr() feature-detect, not an attribute.
specAttrs.delete(P + "x");
for (const name of new Set([...specAttrs, ...known.keys()])) {
  ok(known.has(name), `SPEC.md names ${name}, which the editor data doesn't define`);
  ok(mentions(full, name), `llms-full.txt never mentions ${name}`);
  ok(mentions(llms, name), `llms.txt never mentions ${name}`);
}
console.log(`coverage: ${specAttrs.size} attributes named in SPEC.md, ${known.size} in the editor data`);

// ---- 2. examples -------------------------------------------------------
const examples = [...llms.matchAll(/```html\n([\s\S]*?)```/g)].map((m) => m[1]);
ok(examples.length >= 3, `llms.txt has ${examples.length} html examples, expected at least 3`);
for (const [i, ex] of examples.entries()) {
  for (const m of ex.matchAll(/(data-⚓️-[a-z-]+)(?:="([^"]*)")?/g)) {
    const [, name, value] = m;
    const def = known.get(name);
    ok(def, `example ${i + 1}: unknown attribute ${name}`);
    if (!def || value === undefined || value.startsWith("--")) continue;
    if (def.values?.length) ok(def.values.some((v) => v.name === value), `example ${i + 1}: ${name}="${value}" is not one of ${def.values.map((v) => v.name).join(", ")}`);
  }
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
const near = (a, b) => Math.abs(a - b) <= 1.5;
let flipChecks = 0;
for (const [i, ex] of examples.entries()) {
  const markup = ex.replace(/<\/?body[^>]*>/g, "");
  const isShell = /<body\b/.test(ex);
  const html = `<!doctype html><html><head><style>${libCss}</style>
    <style>body { margin: 0; ${isShell ? "" : "padding: 200px 300px;"} } main { display: block; margin-inline-start: 200px; block-size: 300px; }</style>
    </head><body ${isShell ? P + "root" : ""}>${markup}</body></html>`;
  await page.setContent(html);
  const result = await page.evaluate((P) => {
    const box = (el) => el.getBoundingClientRect().toJSON();
    const out = [];
    for (const pop of document.querySelectorAll("[popover]")) pop.showPopover();
    for (const t of document.querySelectorAll(`[${CSS.escape(P + "to")}]`)) {
      const anchor = document.querySelector(`[${CSS.escape(P + "name")}="${t.getAttribute(P + "to")}"]`);
      const gap = parseFloat(getComputedStyle(t).marginBlockStart) || 0;
      out.push({ kind: "to", to: t.getAttribute(P + "to"), attrs: t.getAttributeNames(), gap, t: box(t), a: anchor && box(anchor) });
    }
    // pin-top + pin-x: flush to the top of the root, full width.
    for (const t of document.querySelectorAll(`[${CSS.escape(P + "pin-top")}][${CSS.escape(P + "pin-x")}]`)) {
      out.push({ kind: "pin", t: box(t), a: box(t.closest(`[${CSS.escape(P + "root")}]`)) });
    }
    for (const t of document.querySelectorAll(`[${CSS.escape(P + "before")}^="--"]`)) {
      const anchor = document.querySelector(`[${CSS.escape(P + "name")}="${t.getAttribute(P + "before")}"]`);
      out.push({ kind: "before", t: box(t), a: anchor && box(anchor) });
    }
    return out;
  }, P);
  ok(result.length > 0, `example ${i + 1}: nothing anchored to check`);
  for (const r of result) {
    if (!r.a) { fail(`example ${i + 1}: no anchor for ${JSON.stringify(r)}`); continue; }
    if (r.kind === "before") {
      ok(near(r.t.right, r.a.left) && near(r.t.top, r.a.top) && near(r.t.height, r.a.height), `example ${i + 1}: before/stretch-y target isn't flush before its anchor (${JSON.stringify(r)})`);
      continue;
    }
    const has = (a) => r.attrs.includes(P + a);
    if (r.kind === "pin") {
      ok(near(r.t.top, r.a.top) && near(r.t.left, r.a.left) && near(r.t.width, r.a.width), `example ${i + 1}: pin-top + pin-x target isn't across the top of its root (${JSON.stringify(r)})`);
      continue;
    }
    if (has("below")) ok(near(r.t.top, r.a.bottom + r.gap), `example ${i + 1}: ${r.to} target isn't below its anchor`);
    if (has("above")) ok(near(r.t.bottom, r.a.top), `example ${i + 1}: ${r.to} target isn't above its anchor`);
    if (has("align-leading")) ok(near(r.t.left, r.a.left), `example ${i + 1}: ${r.to} target isn't leading-aligned`);
    if (has("sync-width")) ok(near(r.t.width, r.a.width), `example ${i + 1}: ${r.to} target isn't as wide as its anchor`);
    if (has("align-x")) ok(near(r.t.left + r.t.width / 2, r.a.left + r.a.width / 2), `example ${i + 1}: ${r.to} target isn't centred`);
  }
  // The fallback: park each flip-y target's anchor against the edge it would
  // overflow, reopen, and expect the other side.
  const flips = await page.evaluate(async (P) => {
    const out = [];
    for (const t of document.querySelectorAll(`[${CSS.escape(P + "try")}="flip-y"]`)) {
      const anchor = document.querySelector(`[${CSS.escape(P + "name")}="${t.getAttribute(P + "to")}"]`);
      const below = t.hasAttribute(P + "below");
      Object.assign(anchor.style, { position: "fixed", insetInlineStart: "300px", [below ? "bottom" : "top"]: "4px" });
      t.hidePopover?.();
      t.showPopover?.();
      await new Promise(requestAnimationFrame);
      const tb = t.getBoundingClientRect(), ab = anchor.getBoundingClientRect();
      out.push({ below, flipped: below ? tb.bottom <= ab.top + 1.5 : tb.top >= ab.bottom - 1.5 });
    }
    return out;
  }, P);
  flipChecks += flips.length;
  for (const f of flips) ok(f.flipped, `example ${i + 1}: data-⚓️-try="flip-y" didn't flip ${f.below ? "above" : "below"} at the viewport edge`);
}
await browser.close();
ok(flipChecks >= 2, `only ${flipChecks} flip-y fallbacks exercised`);
console.log(`examples: ${examples.length} rendered against the library in Chromium, ${flipChecks} flip-y fallbacks forced`);

// ---- 3. markdown twins -------------------------------------------------
function* htmlFiles(dir) {
  for (const f of readdirSync(dir)) {
    const p = path.join(dir, f);
    if (statSync(p).isDirectory()) yield* htmlFiles(p);
    else if (f.endsWith(".html")) yield p;
  }
}
let twins = 0;
for (const file of htmlFiles(dist)) {
  const href = read(file).match(/<link\b[^>]*type="text\/markdown"[^>]*\bhref="([^"]+)"/)?.[1];
  if (!href) continue;
  twins++;
  const md = path.join(dist, href.replace(/^\//, ""));
  const rel = path.relative(dist, file);
  if (!existsSync(md)) { fail(`${rel}: markdown twin ${href} doesn't exist`); continue; }
  const text = read(md);
  ok(/^# \S/.test(text), `${href}: doesn't start with an h1`);
  const prose = text.replace(/(`{3,})[\s\S]*?\1/g, "").replace(/`[^`\n]*`/g, "");
  ok(!/<(div|span|button|figure|svg)\b|class="/.test(prose), `${href}: HTML left outside code fences`);
  ok(!/\[View \.md\]|Copy as markdown/.test(text), `${href}: the twin's own buttons leaked into it`);
  const codeBlocks = (read(file).match(/<figure class="code"/g) ?? []).length;
  const fences = (text.match(/^```/gm) ?? []).length / 2;
  ok(fences >= codeBlocks, `${href}: page has ${codeBlocks} code blocks, twin has ${fences} fences`);
}
ok(twins >= 25, `only ${twins} pages link a markdown twin`);
console.log(`twins: ${twins} pages link a markdown twin, all present`);

console.log(`${checks} checks, ${failures.length} failed`);
if (failures.length) {
  for (const f of failures) console.error("  ✗ " + f);
  process.exit(1);
}
