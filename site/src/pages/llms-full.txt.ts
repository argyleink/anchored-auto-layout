// Everything an assistant needs in one request: llms.txt, SPEC.md, and the
// generated attribute reference (forms + exact declarations) from the CSS.
import type { APIRoute } from "astro";
import { readRoot } from "../lib/markdown";
import { sections, customProperties } from "../lib/reference";

export const GET: APIRoute = () => {
  const ref = sections
    .map((s) => {
      const attrs = s.attrs
        .map((a) => {
          const forms = a.forms
            .filter((f) => f.rules.some((r) => !r.combined))
            .map((f) => {
              const rules = f.rules
                .filter((r) => !r.combined)
                .map((r) => `${r.context ? r.context + " " : ""}${r.selector} { ${r.decls.join("; ")} }`)
                .join("\n    ");
              const note = f.value && a.valueNotes[f.value] ? ` — ${a.valueNotes[f.value]}` : "";
              return `  - ${f.example}${note}\n    ${rules}`;
            })
            .join("\n");
          return `### ${a.full}\n\n${a.description}\n\n${forms}`;
        })
        .join("\n\n");
      return `## ${s.number}. ${s.title}\n\n${attrs}`;
    })
    .join("\n\n");
  const props = customProperties.map((p) => `- ${p.name} (default ${p.fallback})`).join("\n");
  const body = [
    readRoot("llms.txt").trim(),
    "---\n\n# SPEC.md\n\n" + readRoot("SPEC.md").replace(/^# .*\n/, "").trim(),
    "---\n\n# Attribute reference (generated from anchored-auto-layout.css)\n\n" + ref,
    "## Custom properties\n\n" + props,
  ].join("\n\n");
  return new Response(body + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
