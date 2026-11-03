# ⚓️ anchored-auto-layout

Zero-JS, HTML-first CSS for [CSS Anchor Positioning](https://developer.mozilla.org/docs/Web/CSS/CSS_anchor_positioning), with an iOS Auto Layout-style `data-⚓️-*` attribute API. No ResizeObservers, no portals, no z-index wars.

## Install

```sh
npm i anchored-auto-layout
```

```css
@import "anchored-auto-layout";        /* readable source */
@import "anchored-auto-layout/min";    /* minified */
```

Or link the file directly: `node_modules/anchored-auto-layout/anchored-auto-layout.css`.

## Use

```html
<button data-⚓️-name="--btn" popovertarget="tip">Hover me</button>
<div id="tip" popover data-⚓️-to="--btn" data-⚓️-below data-⚓️-sync-width>
  Anchored below the button, same width.
</div>
```

`data-⚓️-to` picks the anchor; modifiers like `below`, `above`, `before`, `after`, `align-*`, `stretch-*`, `fill`, and `sync-width` position and size the target relative to it.

## What ships

- `anchored-auto-layout.css`, `dist/anchored-auto-layout.min.css`: the library
- `SPEC.md`: full attribute reference and known browser limitations
- `anchored-auto-layout.html-data.json`: VS Code autocomplete data (`html.customData`)
- `llms.txt`: context file for LLM assistants

## Browser support

Needs CSS Anchor Positioning **and typed `attr()`**, which is how each `--name` reaches CSS: **Chrome/Edge 133+**. Safari isn't supported in a stable release yet (typed `attr()` is Technology Preview only), and Firefox is untested by the library's own suite. Feature-detect with `@supports (anchor-name: attr(data-x type(<custom-ident>)))`. See `SPEC.md` for the per-feature matrix and known limitations.

## License

MIT
