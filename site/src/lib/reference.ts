// Builds the attribute reference straight from the library's own files so the
// docs can't drift from what actually ships:
//   - anchored-auto-layout.css: sections (its "N. Title" banner comments),
//     which attributes exist, which value forms each one accepts, and the
//     exact declarations each form applies (the "Styles" column).
//   - anchored-auto-layout.html-data.json: the one-line description and the
//     per-value notes editors show in autocomplete.
// Anything defined in the CSS but missing from html-data (or the reverse) is
// surfaced in `drift`, rendered on the page and logged at build time.
import { readFileSync } from "node:fs";
import path from "node:path";

const repoRoot = path.resolve(process.cwd(), "..");
const css = readFileSync(path.join(repoRoot, "anchored-auto-layout.css"), "utf8");
const htmlData = JSON.parse(
  readFileSync(path.join(repoRoot, "anchored-auto-layout.html-data.json"), "utf8"),
) as { globalAttributes: { name: string; description: string; values?: { name: string; description?: string }[] }[] };

const PREFIX = "data-⚓️-";

export type Form = {
  /** "boolean" (=""), "named" (^="--"), "value" (="x"), "presence" (bare) */
  kind: "boolean" | "named" | "value" | "presence";
  value?: string;
  /** Markup to show for this form */
  example: string;
  rules: { selector: string; decls: string[]; context?: string; combined: boolean }[];
};

export type Attr = {
  name: string; // without prefix, e.g. "below"
  full: string; // data-⚓️-below
  description: string;
  valueNotes: Record<string, string>;
  forms: Form[];
  section: string;
  sectionId: string;
};

export type Section = { id: string; title: string; number: number; note: string; attrs: Attr[] };

type RawRule = { selectors: string[]; decls: string[]; context?: string; section: string; sectionNote: string };

function slug(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

// The library's own feature test wraps every anchor rule. Repeating it on each
// attribute would bury the declarations, so it isn't reported as context.
const isSupportGate = (head: string) => head.startsWith("@supports (anchor-name: attr(");

// Tiny brace-matching parser. The library file is flat CSS plus a few at-rule
// wrappers (@supports, @starting-style, @media), so this is enough and keeps
// the docs build dependency-free.
function parse(source: string): { rules: RawRule[]; sections: { title: string; number: number; note: string }[] } {
  const rules: RawRule[] = [];
  const sections: { title: string; number: number; note: string }[] = [];
  let section = "Preamble";
  let sectionNote = "";
  let i = 0;
  const stack: string[] = [];
  let buf = "";
  let pendingComment = "";

  const flushRule = (selectorText: string, body: string) => {
    const context = stack.filter((head) => !isSupportGate(head)).join(" ") || undefined;
    const selectors = selectorText
      // Which elements a rule skips says nothing about the attributes it names.
      .replace(/:where\(:not\([^()]*\)\)/g, "")
      .split(/,(?![^(]*\))/)
      .map((s) => s.trim())
      .filter(Boolean);
    const decls = body
      .split(";")
      .map((d) => d.replace(/\s+/g, " ").trim())
      .filter(Boolean);
    rules.push({ selectors, decls, context, section, sectionNote });
  };

  while (i < source.length) {
    if (source.startsWith("/*", i)) {
      const end = source.indexOf("*/", i + 2);
      const text = source.slice(i + 2, end).trim();
      const banner = text.match(/^=+\s*\n\s*(\d+)\.\s*(.+?)\s*\n\s*=+$/s);
      if (banner) {
        section = banner[2].trim();
        sections.push({ title: section, number: Number(banner[1]), note: "" });
        sectionNote = "";
        pendingComment = "";
      } else {
        pendingComment = text;
        // The first prose comment inside a section is its overview.
        const current = sections[sections.length - 1];
        if (current && !current.note) {
          current.note = text.replace(/\s*\n\s*/g, " ");
          sectionNote = current.note;
        }
      }
      i = end + 2;
      continue;
    }
    const ch = source[i];
    if (ch === "{") {
      const head = buf.trim();
      buf = "";
      if (head.startsWith("@")) {
        stack.push(head);
        i++;
        continue;
      }
      const end = source.indexOf("}", i);
      flushRule(head, source.slice(i + 1, end));
      i = end + 1;
      continue;
    }
    if (ch === "}") {
      stack.pop();
      buf = "";
      i++;
      continue;
    }
    buf += ch;
    i++;
  }
  void pendingComment;
  return { rules, sections };
}

const { rules, sections: rawSections } = parse(css);

const attrRe = /\[data-⚓️-([a-z-]+)(?:(\^?=)"([^"]*)")?\]/g;

function formOf(op: string | undefined, value: string | undefined): { kind: Form["kind"]; value?: string } {
  if (!op) return { kind: "presence" };
  if (op === "^=") return { kind: "named" };
  if (value === "") return { kind: "boolean" };
  return { kind: "value", value };
}

const attrs = new Map<string, Attr>();
const htmlByName = new Map<string, (typeof htmlData.globalAttributes)[number]>();
for (const entry of htmlData.globalAttributes) {
  const name = entry.name.replace(PREFIX, "");
  const prev = htmlByName.get(name);
  // html-data currently lists data-⚓️-side twice; keep the richer entry.
  const richness = (e: typeof entry) => (e.values ?? []).filter((v) => v.description).length;
  if (!prev || richness(entry) > richness(prev)) htmlByName.set(name, entry);
}

// The "remove from flow" rules (position: absolute; one for anchor attributes,
// one for pins) touch almost every attribute. It's true for each of them, but listing it inside
// every attribute buries the interesting declarations, so it's reported once
// as a shared rule instead.
export const sharedRules: { title: string; selectorCount: number; decls: string[] }[] = [];

const isFlowRemovalRule = (rule: RawRule) => rule.decls.join() === "position: absolute";

for (const rule of rules) {
  const isFlowRemoval = isFlowRemovalRule(rule);
  if (isFlowRemoval) {
    const count = rule.selectors.join().match(attrRe)!.length;
    if (sharedRules.length) sharedRules[0].selectorCount += count;
    else sharedRules.push({ title: "Removed from flow", selectorCount: count, decls: rule.decls });
  }
  // Section 8's keyword variables are plumbing, not a value form of their own.
  if (rule.decls.every((d) => /^--⚓️-(valid|visible):/.test(d))) continue;
  for (const selector of rule.selectors) {
    const found = [...selector.matchAll(attrRe)];
    for (const [, name, op, value] of found) {
      if (!attrs.has(name)) {
        const html = htmlByName.get(name);
        const valueNotes: Record<string, string> = {};
        for (const v of html?.values ?? []) if (v.description) valueNotes[v.name] = v.description;
        attrs.set(name, {
          name,
          full: PREFIX + name,
          description: html?.description ?? "",
          valueNotes,
          forms: [],
          section: rule.section,
          sectionId: slug(rule.section),
        });
      }
      if (isFlowRemoval) continue;
      const attr = attrs.get(name)!;
      const f = formOf(op, value);
      let form = attr.forms.find((x) => x.kind === f.kind && x.value === f.value);
      if (!form) {
        const example =
          f.kind === "named"
            ? `${PREFIX}${name}="--name"`
            : f.kind === "value"
              ? `${PREFIX}${name}="${f.value}"`
              : `${PREFIX}${name}`;
        form = { ...f, example, rules: [] };
        attr.forms.push(form);
      }
      if (!form.rules.some((r) => r.selector === selector && r.context === rule.context)) {
        form.rules.push({ selector, decls: rule.decls, context: rule.context, combined: found.length > 1 });
      }
    }
  }
}

// Order forms: boolean/presence first, named second, values in source order.
const order = { presence: 0, boolean: 1, named: 2, value: 3 } as const;
for (const a of attrs.values()) {
  a.forms.sort((x, y) => order[x.kind] - order[y.kind]);
}

// An attribute belongs to the section where it is first *defined* — the
// first rule that is about it alone, not a combined selector.
for (const a of attrs.values()) {
  const own = rules.find(
    (r) =>
      !isFlowRemovalRule(r) &&
      r.selectors.some((s) => {
        const m = [...s.matchAll(attrRe)];
        return m.length === 1 && m[0][1] === a.name;
      }),
  );
  if (own) {
    a.section = own.section;
    a.sectionId = slug(own.section);
  }
}

export const sections: Section[] = rawSections
  .map((s) => ({
    id: slug(s.title),
    title: s.title,
    number: s.number,
    note: s.note,
    attrs: [...attrs.values()].filter((a) => a.section === s.title),
  }))
  .filter((s) => s.attrs.length);

export const allAttrs = [...attrs.values()];

export const customProperties = [...new Set([...css.matchAll(/var\((--⚓️-[a-z-]+),\s*([^)]+)\)/g)].map((m) => `${m[1]}|${m[2]}`))].map(
  (s) => {
    const [name, fallback] = s.split("|");
    return { name, fallback };
  },
);

export const drift = {
  inCssNotHtmlData: allAttrs.filter((a) => !htmlByName.has(a.name)).map((a) => a.full),
  inHtmlDataNotCss: [...htmlByName.keys()].filter((n) => !attrs.has(n)).map((n) => PREFIX + n),
  duplicatedInHtmlData: [
    ...new Set(
      htmlData.globalAttributes
        .map((e) => e.name)
        .filter((n, i, all) => all.indexOf(n) !== i),
    ),
  ],
};

if (drift.inCssNotHtmlData.length || drift.inHtmlDataNotCss.length || drift.duplicatedInHtmlData.length) {
  console.warn("[reference] html-data drift:", JSON.stringify(drift));
}

export const libraryBytes = Buffer.byteLength(css, "utf8");
