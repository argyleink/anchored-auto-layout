// Astro integration: after the build, writes the markdown twin of every page
// whose <head> asks for one with
//   <link rel="alternate" type="text/markdown" href="/docs/x.md" data-md-twin="html">
// (Docs.astro adds it; pages whose twin comes from data use data-md-twin="route"
// and an endpoint instead). The twin is the page's article converted with
// turndown: code blocks become fenced blocks in their language, glossary
// tooltips and sidenotes become parentheticals, demos become links, chrome
// (copy buttons, the "next" link, anything marked data-md-skip) is dropped.
// Generated from the built HTML, so it can't drift from the page.
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import TurndownService from "turndown";
import { gfm } from "turndown-plugin-gfm";

const LINK = /<link\b[^>]*\btype="text\/markdown"[^>]*>/;
const FENCE = "```";
const block = (s) => `\n\n${s}\n\n`;
const fenced = (code, lang = "") => {
  const ticks = code.includes(FENCE) ? FENCE + "`" : FENCE;
  return block(`${ticks}${lang}\n${code.replace(/\n+$/, "")}\n${ticks}`);
};
const isEl = (n) => n.nodeType === 1;

function* htmlFiles(dir) {
  for (const f of readdirSync(dir)) {
    const p = path.join(dir, f);
    if (statSync(p).isDirectory()) yield* htmlFiles(p);
    else if (f.endsWith(".html")) yield p;
  }
}

/** The outer HTML of the first <article class="docs-article">, nesting-aware. */
function article(html) {
  const start = html.search(/<article\b[^>]*class="[^"]*\bdocs-article\b/);
  if (start < 0) return "";
  const re = /<(\/?)article\b[^>]*>/g;
  re.lastIndex = start;
  let depth = 0;
  for (let m; (m = re.exec(html)); ) {
    depth += m[1] ? -1 : 1;
    if (depth === 0) return html.slice(start, m.index + m[0].length);
  }
  return html.slice(start);
}

export function toMarkdown(html) {
  const td = new TurndownService({ headingStyle: "atx", codeBlockStyle: "fenced", bulletListMarker: "-", emDelimiter: "*" });
  td.use(gfm);
  td.remove(["script", "style", "template", "svg", "form", "noscript"]);
  // addRule() puts the newest rule first, and added rules beat turndown's own
  // (a <p data-md-skip> would otherwise match "paragraph" before any remove()),
  // so generic rules go first and the specific ones after them.
  td.addRule("other-buttons", { filter: "button", replacement: () => "" });
  td.addRule("bare-pre", { filter: "pre", replacement: (_c, n) => fenced(n.textContent) });
  td.addRule("iframe", {
    filter: "iframe",
    replacement: (_c, n) => block(`[${n.getAttribute("title") || "Live demo"}](${n.getAttribute("src")})`),
  });
  // Interactive diagrams don't read as text: name them.
  td.addRule("diagram", {
    filter: (n) => n.nodeName === "FIGURE" && !n.classList.contains("code") && n.hasAttribute("aria-label"),
    replacement: (_c, n) => block(`*(Interactive diagram on the page: ${n.getAttribute("aria-label")}.)*`),
  });
  // Highlighted code: Astro's <Code> wraps every line in spans; take the text.
  td.addRule("code-figure", {
    filter: (n) => n.nodeName === "FIGURE" && n.classList.contains("code"),
    replacement: (_c, n) => {
      const lang = n.getAttribute("data-lang") || "";
      const cap = n.querySelector("figcaption")?.textContent.trim();
      return (cap ? block(`${cap}:`) : "") + fenced(n.querySelector("pre")?.textContent ?? "", lang === "txt" ? "" : lang);
    },
  });
  // Glossary terms: the button is the word, its popover the definition.
  td.addRule("term", { filter: (n) => n.nodeName === "BUTTON" && n.hasAttribute("data-term"), replacement: (c) => c });
  td.addRule("tip", {
    filter: (n) => isEl(n) && n.hasAttribute("popover") && n.getAttribute("role") === "tooltip",
    replacement: (c) => ` (${c.replace(/^\*\*(.+?)\*\*\s*/, "$1: ").trim()})`,
  });
  // Sidenotes: drop the reference number, inline the note.
  td.addRule("sn-ref", { filter: (n) => n.nodeName === "SUP" && n.classList.contains("sn-ref"), replacement: () => "" });
  td.addRule("sidenote", {
    filter: (n) => isEl(n) && n.classList.contains("sidenote"),
    replacement: (_c, n) => {
      const text = [...n.childNodes]
        .filter((c) => !(isEl(c) && c.classList.contains("sn-n")))
        .map((c) => c.textContent)
        .join("")
        .trim();
      return ` (Note: ${text})`;
    },
  });
  td.addRule("skip", { filter: (n) => isEl(n) && n.hasAttribute("data-md-skip"), replacement: () => "" });
  return td
    .turndown(html)
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export default function mdTwins() {
  return {
    name: "md-twins",
    hooks: {
      // `astro dev`: convert on request, so "View .md" and "Copy as markdown"
      // work there too. /docs/x.md -> render /docs/x/, convert if it asks.
      "astro:server:setup": ({ server }) => {
        server.middlewares.use(async (req, res, next) => {
          const { pathname } = new URL(req.url ?? "/", "http://dev");
          if (!pathname.endsWith(".md")) return next();
          try {
            const { port } = server.httpServer.address();
            const r = await fetch(`http://localhost:${port}${pathname.slice(0, -3)}/`);
            const html = await r.text();
            const link = html.match(LINK)?.[0];
            if (!r.ok || !link || !/data-md-twin="html"/.test(link)) return next();
            res.setHeader("Content-Type", "text/markdown; charset=utf-8");
            res.end(toMarkdown(article(html)) + "\n");
          } catch {
            next();
          }
        });
      },
      "astro:build:done": ({ dir, logger }) => {
        const out = fileURLToPath(dir);
        let n = 0;
        for (const file of htmlFiles(out)) {
          const html = readFileSync(file, "utf8");
          const link = html.match(LINK)?.[0];
          if (!link || !/data-md-twin="html"/.test(link)) continue;
          const href = link.match(/\bhref="([^"]+)"/)[1];
          const body = article(html);
          if (!body) throw new Error(`md-twins: ${path.relative(out, file)} asks for a twin but has no .docs-article`);
          const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
          const md = toMarkdown(body) + (canonical ? `\n\n---\n\nSource: ${canonical}\n` : "\n");
          const dest = path.join(out, href.replace(/^\//, ""));
          mkdirSync(path.dirname(dest), { recursive: true });
          writeFileSync(dest, md);
          n++;
        }
        logger.info(`wrote ${n} markdown twins`);
      },
    },
  };
}
