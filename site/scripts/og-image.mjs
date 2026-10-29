// Renders the share card and the PNG icons into public/:
//   og.png (1200x630) from scripts/og-template.html
//   favicon-32.png and apple-touch-icon.png (180) from public/favicon.svg
// Run from the repo root (Playwright lives in the root devDependencies):
//   node site/scripts/og-image.mjs
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pub = (f) => path.join(site, "public", f);
const browser = await chromium.launch();

const og = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, colorScheme: "light" });
await og.goto(pathToFileURL(path.join(site, "scripts", "og-template.html")).href);
await og.evaluate(() => document.fonts.ready);
await og.screenshot({ path: pub("og.png") });

// Icons: the light-mode mark on paper, with breathing room for the apple icon.
const svg = readFileSync(pub("favicon.svg"), "utf8");
for (const [file, size, pad, bg] of [["favicon-32.png", 32, 0, "transparent"], ["apple-touch-icon.png", 180, 28, "#f6f5f1"]]) {
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1, colorScheme: "light" });
  await page.setContent(`<body style="margin:0;background:${bg};display:grid;place-items:center;width:${size}px;height:${size}px">
    <div style="width:${size - pad * 2}px;height:${size - pad * 2}px">${svg.replace("<svg ", '<svg width="100%" height="100%" ')}</div></body>`);
  await page.screenshot({ path: pub(file), omitBackground: bg === "transparent" });
}

await browser.close();
console.log("wrote og.png, favicon-32.png, apple-touch-icon.png");
