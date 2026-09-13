# Specification: Anchored Auto Layout ⚓️ (v1.0.0)

A zero-JS, HTML-first constraint layout engine mapping CSS Anchor Positioning to an iOS Auto Layout-style DOM API.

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
| Morphing (AIM) | `data-⚓️-transition="morph"`, `data-⚓️-morph-from[="--anchor"]` | Animates an element from a collapsed state inside an anchor's bounding box to its final layout. `morph-from` sets the `@starting-style` origin (explicit anchor, or implicit/boolean to default to the element's own target); `transition="morph"` applies the spatial transition (`inset`, `width`, `height`, `position-area`, `opacity`). Requires `interpolate-size: allow-keywords` (auto-applied to every `data-⚓️-root`/`data-⚓️-to`). |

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
