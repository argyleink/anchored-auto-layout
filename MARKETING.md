# Anchored Auto Layout

**The zero-JS constraint layout engine for the modern web.**

Anchored Auto Layout is a declarative, Auto Layout-inspired CSS utility library powered by the CSS Anchor Positioning API. It brings the power of desktop-class constraint solvers to the DOM. Stop writing JavaScript ResizeObservers, fighting Z-index wars, and managing complex React Portals just to keep a tooltip attached to a button. Like Tailwind CSS, it lives entirely in your HTML attributes—but strictly focused on spatial relationships, collision resolution, and layered UI.

## The Elevator Pitch

Web layout was built for documents, which is why building desktop-class application shells and layered UIs (dropdowns, tooltips, context menus) feels like a hack. Anchored Auto Layout changes the paradigm. By mapping CSS Anchor primitives to an intuitive, attribute-based API, you can bind elements to one another across completely different DOM trees. It is a one-way constraint solver that handles spatial math, dynamic collision flipping, and scroll visibility without a single line of JavaScript.

## Inspirations

- **iOS Auto Layout (Cassowary Algorithm):** The philosophy of defining layout through relationships ("View A's leading edge is equal to View B's trailing edge") rather than nested document flow.
- **Tailwind CSS:** The ergonomic, HTML-first developer experience of keeping styling logic co-located with markup.
- **Logical Properties:** Natively embracing `start` and `end` concepts to ensure every layout is automatically RTL and internationalization-friendly.

## The Pitch: Why You Need This

- **The End of Z-Index Wars:** Combine Anchored Auto Layout with the native HTML `popover` attribute to hoist elements to the browser's Top Layer. Your UI physically sits above the DOM, but remains geometrically tethered to its trigger.
- **Zero-JavaScript Math:** Need a sidebar that is exactly 50% of the viewport width minus 32px of padding? Use the built-in multiplier and offset variables directly in your HTML. The CSS `calc()` engine handles the rest at 60fps.
- **Automated Collision Resolution:** Never write logic to detect if a dropdown is hitting the bottom of the screen again. Simply add `data-⚓️-try="flip-y"` and the browser's native C++ engine calculates the bounding box and flips the element to the top of the anchor automatically.
- **Visual Grouping via Emoji:** Leveraging the `⚓️` emoji as a namespace (`data-⚓️-below`) instantly separates your structural constraint attributes from standard styling classes like Tailwind, creating a highly scannable, beautifully organized DOM.

## Feature Highlight

- **Implicit Boolean Routing:** If you specify a target (`data-⚓️-to="--btn"`), all subsequent attributes act as clean boolean flags (`data-⚓️-below`, `data-⚓️-sync-width`), stripping away repetitive boilerplate.
- **Multi-Anchor Pinning:** A single element can pin its top to a header, its left to a sidebar, and its width to a completely separate container.
- **State-Aware Visibility:** Add `data-⚓️-visibility="visible"` and your tooltip will automatically hide itself the moment its anchor trigger scrolls out of the user's viewport.
- **Top-Layer Intelligence:** The library natively strips the aggressive default browser margins and constraints from `<dialog>` and `[popover]` elements, allowing the anchor engine to take total control.
- **Anchored Container Queries:** Every target natively establishes `container-type: anchored`, allowing you to restyle the inside of your popover based on where the browser decided to render it on the outside.

## Gotchas & Limitations

- **Extrinsic vs. Intrinsic Sizing:** This library pulls elements out of the normal document flow (`position: absolute`). Elements will not naturally push their siblings down when their text wraps. You must explicitly design your components to handle internal overflow (`overflow-y: auto`) if they contain dynamic or user-generated content.
