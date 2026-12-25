# Changelog

All notable changes to `anchored-auto-layout`. Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow [semver](https://semver.org/).

## [Unreleased]

### Fixed

- Without typed `attr()` (Safari 26.0, Firefox 151 and older) targets now stay in normal flow. They used to be `position: absolute` with nothing to anchor to, so the content after them slid underneath. `[popover]` and `<dialog>` targets keep the browser's own centering there; before, a popover opened wherever it sat in the markup, often off screen. Elements that are only pinned still pin. Nothing changes in browsers that support typed `attr()`. ([#21](https://github.com/argyleink/anchored-auto-layout/issues/21))
- Chrome 157+ no longer logs a deprecation warning for `position-visibility: anchors-visible`. ([#21](https://github.com/argyleink/anchored-auto-layout/issues/21))

### Changed

- `data-⚓️-tween` now covers stretch and center too: `stretch-x`/`stretch-y` keep their start inset and size from `anchor-size()`, and `align-x`/`align-y="center"`/`center-all` use `anchor(center)` minus half their own size, so swaps between edge, stretch and center states tween instead of snapping. `sync-width`/`sync-height` and author sizes still win. (`7939826`)

### Docs

- SPEC.md documents every attribute the CSS defines (`name`, `to`, `root`, `area`, `align-x`, `align-y`, `center-all`, `align-self`, `scope-name`) and adds a Browser Support matrix.
- README's browser support line corrected: the floor is typed `attr()`, Chrome/Edge 133+.
- `anchored-auto-layout.html-data.json`: removed the duplicate `data-⚓️-side` entry.
- New test page `tests/18-try-order.html` for `data-⚓️-try-order`.

## [1.0.0] - 2026-10-09

First packaged version (prepared for npm, not yet published).

### Added

- Core relationship: `data-⚓️-name` (anchor), `data-⚓️-to` (target, with `container-type: anchored` and `box-sizing: border-box`), `data-⚓️-root`, sub-menu `preserve-3d` contexts, and a zero-specificity top-layer reset for `[popover]`/`<dialog>` targets.
- Parent pins: `data-⚓️-pin-[top|bottom|leading|trailing|x|y|all]`.
- Outside edges `data-⚓️-[above|below|before|after]` and the one-attribute form `data-⚓️-side`, all as logical insets (RTL and vertical writing modes work, native flips work on popovers in both directions).
- Inside alignment `data-⚓️-align-[top|bottom|leading|trailing]`, stretching `data-⚓️-stretch-[x|y]`, and `data-⚓️-fill` (single `inset: anchor(inside)` plus `anchor-size()` width/height, so it doesn't collapse mid-transition).
- Sizing: `data-⚓️-sync-[width|height]` with `--⚓️-mult-[x|y]` and `--⚓️-offset-[x|y]`.
- Position area and alignment: `data-⚓️-area`, `data-⚓️-align-x`/`-align-y="center"`, `data-⚓️-center-all`, `data-⚓️-align-self`.
- Collisions: `data-⚓️-try="flip-[x|y|all]"` and `data-⚓️-try-order="most-[x|y]"`.
- Scoping: `data-⚓️-scope="all|--name"` and `data-⚓️-scope-name`.
- Visibility: `data-⚓️-visibility`, declaring the deprecated plural `anchors-*` keywords then the singular `anchor-*` ones.
- Motion: `data-⚓️-transition="morph|glide"`, `data-⚓️-morph-from` entry morphs via `@starting-style`, opt-in `data-⚓️-tween` for edge swaps, and a `prefers-reduced-motion` fallback.
- Packaging: `dist/anchored-auto-layout.min.css` (+ sourcemap) via `npm run build`, VS Code `html.customData` file, `llms.txt`, README, LICENSE (MIT), and a WPT-style test suite (`npm test`).

[Unreleased]: https://github.com/argyleink/anchored-auto-layout/compare/a32e76e...HEAD
[1.0.0]: https://github.com/argyleink/anchored-auto-layout/commit/a32e76e
