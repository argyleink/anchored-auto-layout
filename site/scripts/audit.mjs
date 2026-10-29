// Functional audit of the docsite. Run from the repo root with a server up:
//   node site/scripts/audit.mjs http://localhost:4321 [--shots dir] [--engine chromium|firefox|webkit] [--no-attr]
// --no-attr simulates an engine without typed attr(): anchor names don't
// resolve and the site's @supports not (anchor-name: attr(...)) rules apply.
// Every check is something the site's copy claims. Prints FAIL lines and
// exits non-zero if any fail. Transitions are disabled while measuring.
import { chromium, firefox, webkit } from "playwright";
import { mkdirSync } from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const base = args.find((a) => a.startsWith("http")) ?? "http://localhost:4321";
const shotsAt = args.indexOf("--shots");
const shots = shotsAt >= 0 ? args[shotsAt + 1] : null;
const engineAt = args.indexOf("--engine");
const engine = engineAt >= 0 ? args[engineAt + 1] : "chromium";
const onlyAt = args.indexOf("--only");
const only = onlyAt >= 0 ? args[onlyAt + 1] : null;
if (shots) mkdirSync(shots, { recursive: true });

const pages = [
  "/",
  "/docs/",
  "/docs/concepts/",
  "/docs/reference/",
  "/docs/browser-support/",
  "/docs/spec/",
  "/llms/",
  "/recipes/",
  "/recipes/02-drag-to-dock/",
  "/playground/",
  "/404.html", // the not-found page itself (unknown paths serve it with a 404)
];

let fails = 0;
const fail = (where, msg) => { fails++; console.log(`FAIL ${where}: ${msg}`); };
const ok = (where, msg) => console.log(`ok   ${where}: ${msg}`);
const check = (where, cond, msg) => (cond ? ok(where, msg) : fail(where, msg));

const browser = await { chromium, firefox, webkit }[engine].launch();
const noAttr = args.includes("--no-attr");
const supported = !noAttr;
const simulateNoAttr = () => {
  let css = "[data-⚓️-name]{anchor-name:none!important} [data-⚓️-to]{position-anchor:none!important} ";
  for (const s of document.styleSheets) for (const r of s.cssRules)
    if (r instanceof CSSSupportsRule && r.conditionText.replace(/ /g, "").startsWith("not(anchor-name:attr")) css += [...r.cssRules].map((x) => x.cssText).join(" ");
  const st = document.createElement("style"); st.textContent = css; document.head.append(st);
};
const noMotion = "*,*::before,*::after{transition:none!important;animation:none!important} html{scroll-behavior:auto!important}";

const rect = (page, sel) =>
  page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height, r: r.right, b: r.bottom };
  }, sel);

for (const width of [1440, 390]) {
  for (const motion of ["no-preference", "reduce"]) {
    if (motion === "reduce" && width === 390) continue;
    const ctx = await browser.newContext({
      viewport: { width, height: width > 500 ? 900 : 844 },
      reducedMotion: motion,
      ...(engine === "chromium" ? { permissions: ["clipboard-read", "clipboard-write"] } : {}),
    });
    for (const p of pages) {
      if (only && !p.includes(only)) continue;
      const where = `${engine} ${width}${motion === "reduce" ? " reduced" : ""} ${p}`;
      const page = await ctx.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(String(e)));
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
      await page.goto(base + p, { waitUntil: "networkidle" });
      await page.addStyleTag({ content: noMotion });
      if (noAttr) await page.evaluate(simulateNoAttr);
      await page.waitForTimeout(150);

      // Page-level: no sideways scroll, nothing anchored left dangling.
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      check(where, overflow <= 1, `no horizontal overflow (${overflow}px)`);

      if (supported) {
        const dangling = await page.evaluate(() => {
          const bad = [];
          document.querySelectorAll("[data-⚓️-to]").forEach((el) => {
            const cs = getComputedStyle(el);
            if (cs.display === "none" || cs.visibility === "hidden") return;
            if (el.hasAttribute("popover") && !el.matches(":popover-open")) return;
            if (el.closest("[hidden], details:not([open])")) return;
            const name = el.getAttribute("data-⚓️-to");
            const has = [...document.querySelectorAll("*")].some((x) => getComputedStyle(x).anchorName.split(",").map((s) => s.trim()).includes(name));
            if (!has && !el.closest(".stage, .hero-stage, .pg, [data-⚓️-scope]")) bad.push(`${el.tagName.toLowerCase()}.${el.className} → ${name}`);
          });
          return bad;
        });
        check(where, dangling.length === 0, `every visible target finds its anchor ${dangling.join("; ")}`);

        // Shell regions are anchored, not in a grid/flex skeleton.
        const shell = await page.evaluate(() =>
          ["[data-shell=header]", "[data-shell=nav]", "[data-shell=aside]", "[data-shell=footer]"].map((s) => {
            const el = document.querySelector(s);
            if (!el) return [s, "absent"];
            const cs = getComputedStyle(el);
            return [s, cs.display === "none" ? "hidden" : cs.position];
          }),
        );
        ok(where, `shell ${shell.map((s) => s.join("=")).join(" ")}`);
        const bodyDisplay = await page.evaluate(() => [getComputedStyle(document.body).display, getComputedStyle(document.querySelector("main") ?? document.body).display]);
        check(where, !/grid|flex/.test(bodyDisplay.join()), `body/main are not grid/flex (${bodyDisplay})`);
      }

      // Header nav: every link visible or reachable through the menu.
      if (width === 390) {
        const menu = await page.$("[popovertarget=site-menu]");
        if (menu) {
          await menu.click();
          await page.waitForTimeout(100);
          const m = await rect(page, "#site-menu");
          const open = await page.evaluate(() => document.getElementById("site-menu")?.matches(":popover-open"));
          check(where, open && m && m.x >= 0 && m.r <= width + 1 && m.h > 100, `phone menu opens inside the viewport ${JSON.stringify(m)}`);
          await page.keyboard.press("Escape");
        } else fail(where, "no menu button");
      }

      // Copy buttons put the code on the clipboard and show the toast above.
      const copy = await page.$("[data-copy]");
      if (copy && supported && engine === "chromium") { // clipboard permission is Chromium-only in Playwright
        await copy.scrollIntoViewIfNeeded();
        await copy.click();
        await page.waitForTimeout(100);
        const clip = await page.evaluate(() => navigator.clipboard.readText().catch(() => ""));
        const t = await rect(page, "#copied");
        const b = await copy.boundingBox();
        check(where, clip.length > 0, `copy writes clipboard (${clip.length} chars)`);
        check(where, t && t.h > 0 && t.b <= b.y + 1 && Math.abs(t.x + t.w / 2 - (b.x + b.width / 2)) < 2, `toast above the copy button`);
      }

      // Glossary terms open on keyboard focus.
      const term = await page.$("[data-term]");
      if (term && supported) {
        await term.focus();
        await page.waitForTimeout(100);
        const open = await page.evaluate(() => {
          const t = document.querySelector("[data-term]");
          const tip = document.getElementById(t.getAttribute("popovertarget"));
          const a = t.getBoundingClientRect(), r = tip.getBoundingClientRect();
          return tip.matches(":popover-open") && (r.bottom <= a.top + 1 || r.top >= a.bottom - 1);
        });
        check(where, open, "term tooltip opens on focus, beside the term");
        await page.keyboard.press("Escape");
      }

      // Sidenotes: in the margin on wide screens, inline on phones.
      const sn = await rect(page, ".sidenote");
      if (sn && supported) {
        const prose = await rect(page, "[data-⚓️-name='--prose']");
        const ref = await rect(page, ".sn-ref");
        if (width >= 1440) check(where, sn.x >= prose.r && Math.abs(sn.y - ref.y) < 12, `sidenote in the margin beside its mark (${Math.round(sn.x)} vs prose ${Math.round(prose.r)})`);
        else check(where, sn.r <= width && sn.x >= 0, "sidenote folds inline");
      }

      // Live popover demo on the getting-started page.
      if (p === "/docs/" && supported) {
        const b = await page.$("[popovertarget=save-tip]");
        await b.scrollIntoViewIfNeeded();
        await b.click();
        await page.waitForTimeout(100);
        const t = await rect(page, "#save-tip"), br = await b.boundingBox();
        const centred = t && t.h > 0 && Math.abs(t.x + t.w / 2 - (br.x + br.width / 2)) < 2;
        const below = t && t.y >= br.y + br.height - 1;
        // WebKit 26.6 takes the flip-y fallback with room to spare; still attached.
        if (engine === "webkit" && centred && !below && t.b <= br.y + 1) ok(where, "live Save popover centred, flipped above (known WebKit behaviour)");
        else check(where, centred && below, "live Save popover sits below, centred");
      }

      // Hero: the four sides, and the keyboard.
      if (p === "/" && supported) {
        const res = await page.evaluate(async () => {
          const t = document.querySelector("[data-hero-target]"), a = document.querySelector("[data-hero-anchor]");
          if (!t || !a) return ["missing"];
          const out = [];
          for (const s of ["above", "below", "before", "after"]) {
            document.querySelector(`[data-side=${s}]`).click();
            await new Promise((r) => setTimeout(r, 50));
            const r = t.getBoundingClientRect(), ar = a.getBoundingClientRect();
            const good = { above: r.bottom <= ar.top + 0.5, below: r.top >= ar.bottom - 0.5, before: r.right <= ar.left + 0.5, after: r.left >= ar.right - 0.5 }[s];
            if (!good) out.push(s);
          }
          return out;
        });
        check(page.url(), res.length === 0, `hero target lands on every side ${res}`);
        // Focus first: focusing scrolls the stage into view on phones, and
        // the rects are viewport-relative.
        await page.focus("[data-hero-anchor]");
        const before = await rect(page, "[data-hero-anchor]");
        await page.keyboard.press("ArrowRight");
        await page.keyboard.press("ArrowDown");
        await page.waitForTimeout(50);
        const after = await rect(page, "[data-hero-anchor]");
        check(where, after.x > before.x && after.y > before.y, "arrow keys move the hero anchor");
      }

      // Reference stages: every control changes the target's box.
      if (p === "/docs/reference/" && supported) {
        const res = await page.evaluate(async () => {
          const bad = [];
          let n = 0;
          for (const fig of document.querySelectorAll("[data-stage]")) {
            const tgt = fig.querySelector(".st-target, .st-badge");
            const btns = [...fig.querySelectorAll(".st-group button")];
            const seen = new Set();
            for (const b of btns) {
              b.click();
              await new Promise((r) => requestAnimationFrame(() => r()));
              const els = [...fig.querySelectorAll(".st-target, .st-badge")].map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round).join(","); });
              seen.add(els.join("|"));
              n++;
            }
            if (btns.length > 1 && seen.size < btns.length) bad.push(`${fig.dataset.stage}: ${seen.size}/${btns.length} distinct`);
            for (const g of fig.querySelectorAll(".st-group")) g.querySelector("button").click();
            await new Promise((r) => requestAnimationFrame(() => r()));
            const r = tgt.getBoundingClientRect(), s = fig.querySelector(".stage").getBoundingClientRect();
            if (r.width === 0 || r.left < s.left - 1 || r.right > s.right + 1 || r.top < s.top - 1 || r.bottom > s.bottom + 1) bad.push(`${fig.dataset.stage}: target outside stage`);
          }
          return { bad, n, stages: document.querySelectorAll("[data-stage]").length };
        });
        check(where, res.bad.length === 0, `${res.stages} stages, ${res.n} controls respond ${res.bad.join("; ")}`);
      }

      if (noAttr) {
        const flow = await page.evaluate(() => ["main", "footer"].map((s) => getComputedStyle(document.querySelector(`[data-shell=${s}]`)).position));
        check(where, flow.every((x) => x === "static"), `shell falls back to normal flow (${flow})`);
      }

      if (p === "/docs/browser-support/") {
        const cells = await page.$$eval("[data-test]", (els) => els.map((e) => e.textContent.trim()));
        check(where, cells.length > 0 && cells.every((c) => c === "Yes" || c === "No"), `probes ran: ${cells.join(" ")}`);
        if (supported && engine === "chromium") {
          const wrong = await page.$$eval("tbody tr", (rows) => {
            const major = +(navigator.userAgent.match(/Chrome\/(\d+)/)?.[1] ?? 0);
            return rows.filter((r) => (r.querySelector("[data-test]").textContent.trim() === "Yes") !== (major >= parseInt(r.querySelector(".ver").textContent))).map((r) => r.querySelector("th").textContent);
          });
          check(where, wrong.length === 0, `each probe matches the stated Chromium version ${wrong}`);
        }
      }

      // Shell geometry: header on top, sidebar left of main and as tall,
      // footer below the last region and as wide.
      if (supported) {
        const g = await page.evaluate(() => {
          const r = (s) => { const e = document.querySelector(s); if (!e || getComputedStyle(e).display === "none") return null; const b = e.getBoundingClientRect(); return { x: b.left, y: b.top + scrollY, vy: b.top, r: b.right, b: b.bottom + scrollY, w: b.width, h: b.height }; };
          return { header: r("[data-shell=header]"), nav: r("[data-shell=nav]"), main: r("[data-shell=main]"), footer: r("[data-shell=footer]"), end: (() => { const f = document.querySelector("[data-shell=footer]"); const n = f.getAttribute("data-⚓️-to"); const e = [...document.querySelectorAll("[data-⚓️-name]")].find((x) => x.getAttribute("data-⚓️-name") === n); const b = e.getBoundingClientRect(); return { x: b.left, r: b.right, b: b.bottom + scrollY }; })(), vw: innerWidth };
        });
        check(where, g.header && g.header.vy === 0 && Math.round(g.header.w) === g.vw, "header pinned across the top");
        if (g.nav) check(where, g.nav.r <= g.main.x && Math.abs(g.nav.y - g.main.y) < 1 && Math.abs(g.nav.h - g.main.h) < 1, "sidebar before main, as tall as main");
        check(where, g.footer.y >= g.end.b - 1 && Math.abs(g.footer.x - g.end.x) < 1 && Math.abs(g.footer.r - g.end.r) < 1, "footer below the last region, same width");
        // the header stays on screen after scrolling
        await page.evaluate(() => scrollTo(0, 2000));
        await page.waitForTimeout(50);
        const hy = await page.evaluate(() => document.querySelector("[data-shell=header]").getBoundingClientRect().top);
        check(where, hy === 0, "header stays at the top while scrolling");
        if (g.nav) {
          const sy = await page.evaluate(() => { const i = document.querySelector(".side-inner"); return i && i.getBoundingClientRect().top; });
          const docH = await page.evaluate(() => document.documentElement.scrollHeight);
          if (docH > 3500) check(where, sy !== null && sy >= 0 && sy < 80, `sidebar list sticks while scrolling (${sy})`);
        }
        await page.evaluate(() => scrollTo(0, 0));
      }

      if (p.startsWith("/recipes/0") && supported) {
        const frame = page.frames().find((f) => f.url().includes("/recipes-live/"));
        check(where, !!frame && (await frame.evaluate(() => document.body.children.length)) > 0, "live frame loads");
        const tabs = await page.$$("[role=tab]");
        if (tabs.length > 1) {
          await tabs[1].click();
          await page.waitForTimeout(50);
          const m = await rect(page, ".tab-marker");
          const tb = await tabs[1].boundingBox();
          const shown = await page.evaluate(() => [...document.querySelectorAll("[role=tabpanel]")].filter((x) => !x.hidden).map((x) => x.id));
          check(where, Math.abs(m.x - tb.x) < 2 && Math.abs(m.w - tb.width) < 2 && shown[0] === "panel-css", "source tabs switch, marker follows");
          await tabs[1].focus();
          await page.keyboard.press("ArrowRight");
          const shown2 = await page.evaluate(() => [...document.querySelectorAll("[role=tabpanel]")].filter((x) => !x.hidden).map((x) => x.id));
          check(where, shown2[0] !== "panel-css", "arrow keys move between tabs");
        }
        const pen = await page.$("form[action*=codepen] input[name=data]");
        const data = pen && JSON.parse(await pen.getAttribute("value"));
        check(where, data && data.html && data.css, "CodePen payload has html and css");
      }

      if (p === "/playground/" && supported) {
        const n = await page.evaluate(() => document.querySelectorAll(".pg [data-⚓️-to], [data-pg] [data-⚓️-to]").length);
        check(where, n > 0, `playground renders anchored targets (${n})`);
      }

      // Keyboard: first Tab after load lands on the skip link.
      await page.reload({ waitUntil: "networkidle" });
      await page.addStyleTag({ content: noMotion });
      await page.keyboard.press("Tab");
      const first = await page.evaluate(() => [document.activeElement?.className, document.activeElement?.getAttribute("href")]);
      if (engine !== "webkit") check(where, first[1] === "#content", `first Tab is the skip link (${first})`); // Safari tabs past links by default

      if (shots) {
        const name = `${engine}${noAttr ? "-noattr" : ""}-${width}${motion === "reduce" ? "-rm" : ""}-${p.replace(/\//g, "_") || "home"}.png`;
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.screenshot({ path: path.join(shots, name), fullPage: false });
      }

      check(where, errors.length === 0, `no console errors ${errors.slice(0, 3).join(" | ")}`);
      await page.close();
    }
    await ctx.close();
  }
}

await browser.close();
console.log(fails ? `\n${fails} failing checks` : "\nall checks pass");
process.exit(fails ? 1 : 0);
