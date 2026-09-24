# Demo ideas to showcase later

Things the current attribute set (`side`, `tween`, `glide`, `fill`, `scope-name`, logical
insets, native flips) makes cheap. Ordered roughly by wow-per-effort. None built yet unless
marked.

## Built
- **12 CodePen-ready demos (ideas 1-12)** — `examples/pens/*`, launcher `examples/pens/index.html`, built by `node scripts/build-pens.mjs`.
- **Animated grid reflow** (Bramus's technique) — `examples/bramus-grid-reflow/`, `fill` + `glide` + `scope-name`.

## `data-⚓️-side` showcases (one value change = the whole interaction)
1. **DevTools dock-side switcher** — a panel docked to `after | below | before` of the page
   content (Chrome's "dock to right/bottom/left/undock"); a 4-way segmented control sets one
   `data-⚓️-side` value and the panel glides around the content. Adam-relevant, instantly
   recognisable. Add `tween` so the panel swings instead of jumping.
2. **Drag-to-dock** — drag a floating card; on release JS picks the nearest side of a target
   (compare pointer to anchor rect) and sets `side`. Picture-in-picture / chat-head snapping.
3. **RTL mirror toggle** — one button flips `dir`; every `before/after` bubble, tooltip and
   menu mirrors with zero extra CSS. Shows off the logical rewrite (the old translate version
   couldn't).
4. **Chat with sender sides** — bubbles `side=before` for them / `after` for me around a
   centre "conversation" anchor, plus a typing indicator anchored to the last message.
5. **Radial / compass menu** — four items with `side=above|below|before|after` around a
   centre anchor that opens with `morph`; hovering re-sides items to reorder.
6. **Smart tooltip that argues with you** — a tooltip whose `side` cycles on click (state
   machine demo) and also carries `data-⚓️-try` so the browser overrides it when there's no
   room; a live readout of "requested side vs actual side" (container-query on
   `@container anchored(fallback)`).
7. **Coach-mark tour that walks around each target** — hop between anchors *and* sides
   (`below`, then `after`, then `above`) with `tween`, no JS position maths (upgrade of the
   homepage tour, which today does JS side picking).
8. **Toasts that pick a side per viewport corner** — stack toasts above/below their anchor
   corner depending on where the anchor lives.

## `glide` / `fill` showcases
9. **Sortable / filterable grid** — filter chips hide tiles; remaining tiles glide into new
   cells (Bramus technique + `glide`). Add drag reorder.
10. **Masonry-ish column reflow** on resize using `scope-name` per column.
11. **Card ↔ list view toggle** — the same tiles glide between a grid and a list layout
    (`fill` on each tile, layout switches by changing the container's CSS, tiles stay anchored
    to their cells).
12. **Tag cloud / calendar heat-map that re-flows** when the container is resized by a drag
    handle.

## Cross-cutting
13. **"X-ray" mode** for every demo (already on the homepage) that draws anchors and sides
    — pairs well with `side` because the label can show the live value.
14. **Reduced-motion toggle** that demonstrates the automatic snap.

## Notes / constraints to remember when building these
- `tween` is horizontal-writing-mode only and can't be combined with `data-⚓️-try`.
- Flip demos need the anchor directly on a non-scrolling viewport (no positioned wrapper),
  see SPEC "data-⚓️-try measures overflow…".
- Native `position-try` doesn't re-evaluate on scroll — the tour-style demos need JS side
  picking (that's exactly where `side` helps).
