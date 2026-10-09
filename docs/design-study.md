# Docsite design study

What the best layout-library docs do well, and what the anchored-auto-layout site takes from them.
Captures live in [`docs/study/`](study/) at 1440px and 390px (taken 2026-10-03/04, Chrome).

## Picking three

"Layout library" is a wide net. The three below are the ones whose *subject* overlaps this
library most, and whose docs are good enough that people cite them as the standard:

| Library | Why it's in the three | What it overlaps with here |
|---|---|---|
| **Floating UI** — [floating-ui.com](https://floating-ui.com/) | The de-facto JS answer to "keep this tooltip attached to that button". Every anchored-auto-layout feature (`try`, `visibility`, `sync-*`) is something Floating UI does in JS middleware. Its docs teach positioning better than MDN does. | Positioning, collisions, flipping, hiding. The thing we replace. |
| **Every Layout** — [every-layout.dev](https://every-layout.dev/) | Heydon Pickering & Andy Bell's catalogue of CSS layout primitives. The most opinionated, best-written layout docs on the web, and pure CSS. | Relationship-first, CSS-only layout; logical properties; "let the browser decide". |
| **Motion** (layout animations) — [motion.dev](https://motion.dev/) | Motion's `layout` prop is the best-known way to animate an element between two layouts. Its docs sell motion by showing it, not describing it. | `morph`, `glide`, `fill`, `tween`: animating between anchored layouts without FLIP. |

Also looked at, and borrowed from in one specific way each:
[GSAP Flip](https://gsap.com/docs/v3/Plugins/Flip/) (deep page-level TOC, "how does it work" section),
[Tailwind CSS](https://tailwindcss.com/docs/position) (the `Class | Styles` reference table),
[Open Props](https://open-props.style/) (a monochrome-leaning, token-forward site that still reads as designed).
GSAP and Tailwind didn't make the three: GSAP Flip is one plugin page inside a huge animation platform,
and Tailwind is a styling system that includes layout rather than a layout library.

## Floating UI

Captures: [`floatingui-home-1440`](study/floatingui-home-1440.png), [`floatingui-home-390`](study/floatingui-home-390.png),
[`floatingui-flip-1440`](study/floatingui-flip-1440.png), [`floatingui-flip-390`](study/floatingui-flip-390.png),
[`floatingui-flip-options-1440`](study/floatingui-flip-options-1440.png).
Pages: [home](https://floating-ui.com/), [flip](https://floating-ui.com/docs/flip), [computePosition](https://floating-ui.com/docs/computePosition).

- **IA.** One concept per page, and the sidebar mirrors the mental model: `computePosition` → `autoUpdate` →
  Middleware (offset, shift, flip, arrow, size, autoPlacement, hide, inline). You can read the sidebar as a table
  of contents for the problem space, not just the site.
- **Live demo beside the explanation.** The flip page opens with a scrollable stage ("Scroll up") where the
  floating element visibly flips as you scroll. You understand `flip` before reading a sentence of prose. The
  demo is the definition.
- **API format.** Each option is an `h3` with its TypeScript type in a code block, a default, then a short
  paragraph and (often) a mini-demo. Options are listed in the right-hand "On this page" rail, which doubles
  as an option index.
- **Weak spots.** Landing page is 3D balloon art + gradient headings (`Smart Anchor Positioning` is a pink→blue
  gradient) — expensive-looking and generic. The hero says nothing about the API. Gradient cards behind every
  page title. On 390px the demo stage is fine but the page header card eats the first screen.
- **Voice.** Plain, precise, a little dry. Explains *why* defaults are what they are ("This prevents the floating
  element from overflowing along its side axis by flipping it to the opposite side by default").

**Take:** every attribute gets a live stage that *is* the explanation; options/values indexed in a right rail.
**Leave:** gradient title cards, mascot art, a hero that doesn't show the API.

## Every Layout

Captures: [`everylayout-home-1440`](study/everylayout-home-1440.png), [`everylayout-home-390`](study/everylayout-home-390.png),
[`everylayout-sidebar-1440`](study/everylayout-sidebar-1440.png), [`everylayout-sidebar-390`](study/everylayout-sidebar-390.png),
[`everylayout-generator-1440`](study/everylayout-generator-1440.png).
Pages: [home](https://every-layout.dev/), [The Sidebar](https://every-layout.dev/layouts/sidebar/).

- **A point of view you can see.** Black on near-white, one condensed display face (Barlow Condensed) for
  headings, a system sans for prose, monospace for UI labels. The dashed vertical rule between nav and
  content is the whole brand — it's a layout diagram. No colour at all, and it doesn't need any.
- **IA as a curriculum.** "Rudiments" (Boxes, Composition, Units, Axioms) before "Layouts" (Stack, Box, Center,
  Cluster, Sidebar…). You learn the thinking before the parts. Each layout page has the same five sections:
  *The problem → The solution → Use cases → The generator → The component*. Predictable enough to skim.
- **Diagrams over screenshots.** Line-drawn wireframes (boxes with text lines) explain every layout. The
  home page's cover art annotates itself with `inline-size`/`block-size` dimension lines.
- **The generator** is a playground with a purpose: a form on the left, `{CSS}` / `<HTML>` tabs on the right,
  output you paste. Thick black borders, no decoration.
- **Voice.** Argumentative and funny. "Even something simple like *putting things next to other things* is a
  quandary." Every page argues for the browser making decisions.
- **Weak spots.** Long pages with no right-hand TOC on desktop (the TOC is a boxed list at the top). Paywall
  interrupts. Little motion — appropriate for them, a gap for us since `morph`/`glide` are features.

**Take:** monochrome with one display face; dimension-line diagrams; a fixed per-page structure; a voice that
argues; generator = form + output side by side.
**Leave:** the boxed top-of-page TOC (we have room for a rail).

## Motion

Captures: [`motion-home-1440`](study/motion-home-1440.png), [`motion-home-390`](study/motion-home-390.png).
Pages: [home](https://motion.dev/), [layout animations](https://motion.dev/docs/react-layout-animations), [examples](https://motion.dev/examples).

- **Brand through restraint plus one move.** Yellow + near-black, a tight grotesk for display, and **monospace
  uppercase with wide tracking for every label and nav item** (`OPEN SOURCE / MIT LICENSE`, `V13.5.0`). The mono
  labels make it feel like an instrument panel; we can get the same effect in monochrome.
- **Facts strip instead of feature cards.** Under the hero: a single row of five plain columns separated by
  hairlines ("FREE", "PRODUCTION READY", "TINY FOOTPRINT"…), not floating cards with icons.
- **Examples are the docs.** The examples gallery is a first-class nav item; each example is code plus a
  running preview, filterable by feature.
- **Motion that is the product.** The site uses its own library for its UI transitions — dogfooding as a sales
  pitch.
- **Weak spots.** Docs are framework-switched (React / JS / Vue) which adds a selector to every page; the home
  page's big empty yellow field at 1440 reads unfinished.

**Take:** mono uppercase labels as the "UI voice"; a hairline facts strip; examples as a primary nav item;
dogfood visibly.
**Leave:** framework switcher (we have one API: HTML attributes).

## Secondary references

- **GSAP Flip** ([page](https://gsap.com/docs/v3/Plugins/Flip/), [`gsap-flip-1440`](study/gsap-flip-1440.png)):
  a "How does Flip work?" section that names the steps, and a deep right-hand Contents rail. Skip: neon
  gradient INFO callouts and a testimonial wall on a reference page.
- **Tailwind** ([position](https://tailwindcss.com/docs/position), [`tailwind-ref-1440`](study/tailwind-ref-1440.png),
  [`tailwind-ref-example-1440`](study/tailwind-ref-example-1440.png)): the **Class | Styles** quick-reference
  table — the utility on the left, the exact CSS it emits on the right — then examples below. The single
  best format for a utility API. Skip: purple example boxes, ads in the TOC rail.
- **Open Props** ([site](https://open-props.style/), [`openprops-1440`](study/openprops-1440.png)): proof a
  token library can be near-monochrome and still have character.

## Design decisions for anchored-auto-layout

1. **Identity: a drafting sheet.** Monochrome ink on paper (dark mode inverts). The only colour is a single
   "constraint red" reserved for anchor relationships — dimension lines, the anchor reveal, the live-demo
   connectors. If something is red, it's an anchor. (Every Layout's discipline, made meaningful.)
2. **Type.** One variable family with a width axis, so display and text are related but distinct: condensed
   heavy cuts for headings (Every Layout), normal width for prose. Monospace uppercase tracked labels for every
   piece of UI chrome — nav, eyebrows, table headers (Motion). Code in a monochrome theme where only the
   attribute names are bright, so the constraint is what you read.
3. **IA.** Start (Getting started, Concepts) → Reference (Attributes, Browser support, Full spec) → Use it
   (Recipes, Playground, llms.txt). Concepts before parts, as Every Layout does. Recipes and Playground are
   top-level nav items (Motion).
4. **Reference format.** Tailwind's two-column table, generated from `anchored-auto-layout.css` +
   `anchored-auto-layout.html-data.json` at build time: *Attribute form | Styles it applies*. Each attribute
   also gets a live stage (Floating UI) built with the real library. Drift between the CSS and html-data is
   printed on the page, not hidden.
5. **Live demo beside code, everywhere.** Landing hero: the API is the hero — a stage you can change on the left,
   the exact markup on the right. Recipes: running demo beside its source.
6. **Dogfood the chrome.** The parts of a docs site that are *relationships* use the library: the nav
   underline, the TOC marker, the recipe preview peek, sidenotes, tooltips, code annotations, the copy toast,
   the mobile menu popover. Page skeleton stays grid/flow — that's what grid is for, and saying so is part of
   the pitch. A "Show constraints" toggle draws every anchor on the page in constraint red.
7. **No slop.** No gradient or glass cards, no purple-blue hero, no emoji bullets, no symmetric three-card
   feature rows (use a hairline facts strip and prose). Voice: first-person-plural, argumentative, short
   sentences, honest about limits (Chrome-only today, scroll doesn't re-flip).
8. **Motion is a feature, so it's opt-out-able.** Every movement uses the library's own `glide`/`morph`, which
   already snap under `prefers-reduced-motion`.
