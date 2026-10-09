// Screenshots every live recipe into public/recipes-thumbs/<slug>.jpg for the
// recipes gallery. Run from the repo root with the dev server up:
//   node site/scripts/recipe-thumbs.mjs http://localhost:4321
// (Playwright lives in the root package's devDependencies.)
import { chromium } from "playwright";
import { readdirSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const base = process.argv[2] ?? "http://localhost:4321";
const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(site, "public", "recipes-thumbs");
mkdirSync(out, { recursive: true });
const slugs = readdirSync(path.join(site, "public", "recipes-live"));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 750 }, deviceScaleFactor: 1, colorScheme: "light" });
for (const slug of slugs) {
  await page.goto(`${base}/recipes-live/${slug}/index.html`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(out, `${slug}.jpg`), type: "jpeg", quality: 72 });
  console.log(slug);
}
await browser.close();
