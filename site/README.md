# anchored-auto-layout docsite

Astro, web platform first. Svelte is used only for the playground. Design rationale: [`docs/design-study.md`](../docs/design-study.md).

```sh
npm run dev      # runs scripts/sync-css.mjs first
npm run build
```

## Nothing is copied by hand

`scripts/sync-css.mjs` runs before `dev` and `build` and copies from the repo root into `public/` (all gitignored):

- `anchored-auto-layout.css`: the site dogfoods the library from this repo, never a CDN.
- `llms.txt`
- every `examples/pens/*` demo, plus `examples/bramus-grid-reflow`, as a live page at `/recipes-live/<slug>/index.html` linking the repo's CSS.

Pages that render repo files at build time:

| Route | Source |
|---|---|
| `/docs/reference/` | `anchored-auto-layout.css` (attributes, forms, declarations) + `anchored-auto-layout.html-data.json` (descriptions). See `src/lib/reference.ts`; drift between the two is printed on the page. |
| `/docs/spec/` | `SPEC.md` |
| `/docs/browser-support/` | the Known Browser Limitations section of `SPEC.md` |
| `/llms/`, `/llms-full.txt` | `llms.txt`, `SPEC.md`, generated reference |
| `/recipes/*` | `examples/pens/*`, `examples/bramus-grid-reflow` |

Recipe thumbnails are committed. Regenerate them after changing a demo, with the dev server up, from the repo root:

```sh
node site/scripts/recipe-thumbs.mjs http://localhost:4321
```

## The site is laid out by the library

`<main>` (`data-⚓️-name="--page"`) is the only region in normal flow. Everything else is placed by `data-⚓️-*` attributes:

| Region | Attributes | Plain CSS it still needs |
|---|---|---|
| `<body>` | `data-⚓️-root` | |
| header | `data-⚓️-pin-top` `data-⚓️-pin-x` | `position: fixed` (the library only does absolute) |
| docs sidebar | `data-⚓️-before="--page"` `data-⚓️-stretch-y="--page"` | width; the list inside is `position: sticky` |
| footer | `data-⚓️-to="<last region>"` `data-⚓️-below` `data-⚓️-stretch-x` | |
| landing regions | each `data-⚓️-below="<previous>"` `data-⚓️-stretch-x="--hero"` | gaps |
| main | — | its own margins (it is the anchor) |

Which regions exist at which width is `display` in media queries; without typed `attr()` an `@supports not` block in `global.css` puts every region back into source-order flow. Smaller anchored pieces: header underline, sidebar and TOC markers, margin notes, tooltips, copy toast, phone menu, source-tab marker, the hero demo and every live stage. **Constraints** in the header outlines all of it, and turns the page into an inspector: a numbered tag per placed box, gap connectors in px, guides and rulers on the box under the pointer, and a panel with its attributes, resolved anchor, computed inset and active `@position-try` fallback. `]` / `[` step through, `Esc` unpins. It's `src/components/Constraints.astro` + `src/lib/constraints.ts` (loaded on first press); every overlay piece is placed by `data-⚓️-*` attributes, JS only measures.

## Checking it

```sh
npm run build && npx astro preview --port 4322   # from site/
node site/scripts/audit.mjs http://localhost:4322                  # from the repo root
node site/scripts/audit.mjs http://localhost:4322 --engine firefox # or webkit
node site/scripts/audit.mjs http://localhost:4322 --no-attr        # simulated old engine
```

The audit exercises every interactive claim on every page at 1440 and 390 wide (and reduced motion) and fails on console errors or sideways scroll.
