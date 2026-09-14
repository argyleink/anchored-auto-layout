# Specification: Anchored Auto Layout ⚓️ (v1.0.0)

A zero-JS, HTML-first constraint layout engine mapping CSS Anchor Positioning to an iOS Auto Layout-style DOM API.

`tests/` has a live, runnable version of everything below — one demo+test HTML file per feature, viewable directly in a browser or checked headlessly via `npm test`. Treat it as the executable source of truth for what actually works, not just this document.

**Editor autocomplete:** `anchored-auto-layout.html-data.json` describes every `data-⚓️-*` attribute (with value suggestions where applicable) in VS Code's [HTML custom data](https://code.visualstudio.com/api/extension-guides/custom-data-tutorial) format. Point your project's `.vscode/settings.json` at it:

```json
{ "html.customData": ["./node_modules/anchored-auto-layout/anchored-auto-layout.html-data.json"] }
```

(This repo's own `.vscode/settings.json` already wires it up locally.)

## Core Principles

- **Relational & Extrinsic:** Position relative to any element, breaking strict DOM hierarchy.
- **Zero-JS Execution:** Math, collisions, and visibility handled entirely by the browser's C++ engine.
- **HTML-First & Distinct:** Layout logic lives in markup. The `data-⚓️-*` namespace visually separates constraints from styling classes.
- **i18n-Native:** Driven by CSS logical properties for automatic RTL layout mirroring.

## Syntax & Routing

- **Explicit (Multi-Anchor):** String values target specific anchors (e.g., `data-⚓️-below="--header"`).
- **Implicit (Boolean):** Setting `data-⚓️-to="--btn"` allows modifiers to act as booleans (e.g., `data-⚓️-below`, `data-⚓️-sync-width`).

## API Reference

| Category | Attributes | Details |
|---|---|---|
| Parent Pins | `data-⚓️-pin-[top\|bottom\|leading\|trailing\|x\|y\|all]` | Pins target to its relative containing block. |
| Outside Edges | `data-⚓️-[above\|below\|before\|after]` | Positions target entirely outside the anchor's edge. |
| Inside Align | `data-⚓️-align-[top\|bottom\|leading\|trailing]` | Flushes target to the inside edge of the anchor. |
| Stretch Bounds | `data-⚓️-stretch-[x\|y]` | Spans the target across the anchor's full axis. |
| Sizing & Math | `data-⚓️-sync-[width\|height]` | Sizes via: `(Anchor * Multiplier) + Offset`. Controlled via CSS variables: `--⚓️-mult-[x\|y]` (default: `1`) and `--⚓️-offset-[x\|y]` (default: `0px`). |
| Collisions | `data-⚓️-try="flip-[x\|y\|all]"`, `data-⚓️-try-order="most-[x\|y]"` | Flips on axis if colliding. Try-order actively hunts for the quadrant with the most available space. |
| Visibility State | `data-⚓️-visibility="[always\|valid\|visible\|no-overflow\|valid-no-overflow\|visible-no-overflow\|all]"` | Maps to the CSS `position-visibility` property (spec: `always \|\| anchors-valid \|\| anchors-visible \|\| no-overflow`, default `anchors-visible`). `valid`/`visible`/`no-overflow` are independently combinable; `all` applies all three (strictest). `always` opts out entirely. |
| Scoping | `data-⚓️-scope="[all\|name]"` | Fences anchor names to a subtree for component reuse. |
| Morphing (AIM) | `data-⚓️-transition="morph"`, `data-⚓️-morph-from[="--anchor"]` | Animates an element from a collapsed state inside an anchor's bounding box to its final layout. `morph-from` sets the `@starting-style` origin (explicit anchor, or implicit/boolean to default to the element's own target); `transition="morph"` applies the spatial transition (`inset`, `width`, `height`, `position-area`, `translate`, `opacity`). Requires `interpolate-size: allow-keywords` (auto-applied to every `data-⚓️-root`/`data-⚓️-to`). `--⚓️-tx`/`--⚓️-ty` (the translate-workaround custom properties `above`/`before`/`align-bottom`/`align-trailing` use — see Known Browser Limitations) are registered via `@property` as `<length-percentage>`, so switching between any of those and a plain inset-based attribute (e.g. below → above) tweens smoothly instead of snapping — verified live by sampling the computed `translate` value every frame across a real transition. |

## Built-In Intelligence Layers

- **Top-Layer Reset:** Applying a target to `<dialog>` or `[popover]` natively strips the browser's aggressive User-Agent centering margins.
- **Sub-Menu Contexts:** Elements acting as both target and anchor automatically establish a pristine 3D containing block (`preserve-3d`) for nested dropdowns.
- **Anchored Container Queries:** Targets automatically inject `container-type: anchored`, allowing internal elements to restyle themselves based on fallback collision flips.
- **Anchor Interpolated Morphing (AIM):** Elements can animate their entry from perfectly collapsed inside an anchor's geometry (`data-⚓️-morph-from`) to their resolved layout, using native `@starting-style` — no JS FLIP technique required.

## Trade-offs & Constraints

- **Extrinsic Handling:** Elements are `position: absolute`. Internal text overflow must be handled manually (`overflow: auto`).
- **Unidirectional:** Circular dependencies (A ↔ B) are ignored by the browser.
- **Prefix Required:** HTML string values must explicitly include double dashes (e.g., `"--header"`).
- **Same-Axis Sizing Conflicts:** `data-⚓️-stretch-[x|y]` (implicit sizing via opposing insets) and `data-⚓️-sync-[width|height]` (explicit `width`/`height`) both resolve the same axis differently. Combine them on different axes freely (e.g. stretch-x + sync-height), but on the *same* axis the explicit `width`/`height` from `sync-*` wins over the stretch insets, per standard over-constrained absolute-positioning sizing rules — the stretch is silently dropped on that axis, not merged.

## Known Browser Limitations (verified live, not authoring bugs)

- **"End-only" insets on `[popover]`/`<dialog>` targets:** current Chromium fails to resolve the opposite (auto) inset on a top-layer element when only one inset-block/inline longhand is set via `anchor()` — confirmed live: a plain, non-top-layer absolutely positioned element resolves this correctly, but the identical CSS on a `[popover]`/`<dialog>` renders pinned at `(0,0)` instead. This silently broke `data-⚓️-above`, `data-⚓️-before`, `data-⚓️-align-bottom`, and `data-⚓️-align-trailing` for the library's flagship top-layer use case (tooltips, menus). **Worked around** by pinning the *start* edge instead and shifting the element back by its own size with `translate` (composed via `--⚓️-tx`/`--⚓️-ty` so two of these can stack on one element without one `translate` declaration clobbering the other's axis).
- **`flip-block`/`flip-inline` used to walk straight back into the end-only-inset bug above — now fixed both directions (`below`&harr;`above`, `after`&harr;`before`) on `[popover]`/`<dialog>` targets.** Traced the exact mechanism live: the browser's own `flip-block` fallback for a `below`-positioned `[popover]` computes to `inset-block-start: 0px` / `inset-block-end: 90px` — i.e. it swaps the declaration into `inset-block-end: anchor(start)`, the exact end-only shape from the bug above. It's not a separate flip-specific bug; the native fallback just walks into the same known failure mode. **Fixed** `data-⚓️-below`+`try` and `data-⚓️-after`+`try` via custom `@position-try` blocks using `position-area` (a different resolution path, confirmed live it doesn't go through end-only-inset auto-resolution at all) instead of the `flip-block`/`flip-inline` keywords — verified live on real `[popover]` targets, and covered by `tests/09-collision-resolution.html`. Two real constraints surfaced building this fix: `@position-try` blocks silently drop both custom-property and `translate` descriptors (confirmed by round-tripping a rule through `cssText` — neither survives), so the `translate` workaround can't be expressed inside one at all; and a leftover explicit inset from the base declaration silently wins over `position-area` on the same axis unless the try block also resets it to `auto`. The reverse direction (`data-⚓️-above`/`data-⚓️-before` flipping) had one more layer to it: their own base declaration already sets `--⚓️-ty`/`--⚓️-tx` to `-100%` (they're themselves one of the end-only shapes needing the translate workaround), and that leftover translate corrupted the `position-area` fallback result by roughly one box-dimension since a try block can't reset a custom property it doesn't set. **Fixed** by rebuilding `above`/`before`'s own base declaration on `position-area` instead of `translate` — but only for `[popover]`/`<dialog>` targets (`:is(dialog, [popover])[data-⚓️-above=""]`/`[data-⚓️-before=""]`): confirmed live that `position-area`'s region is clipped to the element's *containing block*, and a plain absolutely-positioned target inside a containing block that tightly wraps just the anchor (e.g. the common `.cell { position: relative }` pattern, where the anchor is the only in-flow content sizing that box) collapses the area to zero size, rendering the box overlapping the anchor instead of outside it. `[popover]`/`<dialog>` targets don't have this problem (containing block is the viewport, always generously sized), so the fix is scoped there. **Still open:** plain (non-popover/dialog) `above`/`before` flipping, and the explicit named form (`data-⚓️-above="--other"`, still translate-based on every target type since `position-area` only resolves against the element's own `position-anchor`). Covered by `tests/09-collision-resolution.html`.
- **`data-⚓️-stretch-[x|y]` doesn't reliably size a `[popover]`/`<dialog>` target.** Confirmed live: the identical stretch CSS that correctly spans a plain absolutely-positioned element between both anchor edges renders a much shorter box on a `[popover]` target (height came out to less than half the anchor's height in testing). No workaround identified yet — `tests/06-anchor-stretching.html` runs this as a live probe rather than skipping it, so a future browser fix surfaces as an automatic pass instead of staying silently broken.
- **`anchors-valid` (`data-⚓️-visibility="valid"`) is not supported at all** in the current browser (`CSS.supports("position-visibility", "anchors-valid")` returns `false`), while `anchors-visible`, `no-overflow`, and `always` all are. Any `data-⚓️-visibility` value that includes `valid` (`valid`, `valid-no-overflow`, `all`) silently falls back to the property's initial value (`anchors-visible`) instead. Found by the test suite (`tests/10-visibility-state.html`), not by manual testing — worth remembering that a feature's CSS syntax being spec-correct doesn't mean every keyword in it actually shipped yet.
