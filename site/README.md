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

## Where the site uses the library

The page skeleton is CSS grid. Anything that hangs off something else uses `data-⚓️-*`:

- header nav underline (`stretch-x` + `align-bottom` + `glide`; CSS moves the anchor name on hover)
- docs sidebar page marker and scroll-spy TOC marker (`before` + `stretch-y`)
- sidenotes (`align-top` on the mark + `after="--prose"`) and code annotations (notes, plus elbow leaders that use four anchors)
- glossary tooltips and the copy toast (`popover` + `above` + `align-x="center"`, `try="flip-y"`)
- phone menu and constraint-reveal legend (`popover` + `below` + `align-trailing`, `morph-from`)
- recipe gallery preview (`align-top` + `after` + `try="flip-y"` + `glide`, no script)
- recipe source-tab marker, landing-page capability marker, hero demo, and every live stage on the reference page (`scope="all"`)

The **Show constraints** button in the header outlines all of these on any page.
