// The homepage adoption story (components/AdoptStory.astro). Two tracks,
// each a list of steps; every step after the first adds exactly one
// attribute to one element on the stage. Code is generated from the same
// attribute lists the stage applies, so the snippet and the live markup
// can't drift apart.
import { npm } from "./site";

const P = "data-⚓️-";

/** One element in a track's markup: tag/class as written in the code, plus its attributes in the order they are added. */
type El = { key: string; open: string; tag: string; inner: string } | { key: string; raw: string };
/** Physical edges for the stage's edge highlight (the stage is always LTR). */
export type Edge = "top" | "right" | "bottom" | "left";
type Add = { el: string; attr: string; value: string; edges?: { hot: Edge[]; anchor: Edge[] } };

export type Code = { lang: "html" | "css" | "js"; code: string; highlight?: number[]; caption?: string };
export type Step = {
  /** short tag over the title: "Before", "0", "1"… */
  n: string;
  /** the attribute added in this step, as shown on the stage chip */
  chip?: string;
  title: string;
  /** HTML (inline code only) */
  body: string;
  code: Code[];
  /** code this step deletes */
  del?: Code;
  /** cumulative attributes per stage element, after this step */
  state: Record<string, Record<string, string>>;
  /** the element that just got an attribute */
  hot?: string;
  /** edges that just got bound, drawn on the stage: on the element that moved, and on its anchor */
  edges?: { hot: Edge[]; anchor: Edge[] };
  /** stage switches: "js" = the old script positions the menu, "low" = the button sits in a bottom bar */
  flags: string[];
};
export type Track = { id: "existing" | "scratch"; label: string; heading: string; anchor: string; steps: Step[] };

const attrText = (a: Add) => (a.value === "" ? P + a.attr : `${P}${a.attr}="${a.value}"`);

/** Markup for every element, one attribute per line so the new one can be highlighted. */
function markup(els: El[], adds: Add[]) {
  const lines: string[] = [];
  let hl = -1;
  const last = adds.at(-1);
  for (const e of els) {
    if ("raw" in e) {
      lines.push(e.raw);
      continue;
    }
    const mine = adds.filter((a) => a.el === e.key);
    if (!mine.length) {
      lines.push(`<${e.tag}${e.open}>${e.inner}</${e.tag}>`);
      continue;
    }
    const pad = " ".repeat(e.tag.length + 2);
    lines.push(`<${e.tag}${e.open}`);
    mine.forEach((a, i) => {
      if (a === last) hl = lines.length + 1;
      lines.push(pad + attrText(a) + (i === mine.length - 1 ? `>${e.inner}</${e.tag}>` : ""));
    });
  }
  return { code: lines.join("\n"), highlight: hl > 0 ? [hl] : [] };
}

function stateOf(adds: Add[]) {
  const s: Record<string, Record<string, string>> = {};
  for (const a of adds) (s[a.el] ??= {})[P + a.attr] = a.value;
  return s;
}

const install: Omit<Step, "state" | "flags"> = {
  n: "0",
  title: "Add the stylesheet",
  body: `Install it and import it once. Nothing on the page moves: the library only acts on <code>data-⚓️-*</code> attributes.`,
  code: [{ lang: "css", code: `/* npm i ${npm.name} */\n@import "${npm.name}";`, caption: "app.css" }],
};

// ---- Track 1: an existing share menu, placed by script --------------------
const menuEls: El[] = [
  { key: "btn", tag: "button", open: ` class="share"`, inner: "Share" },
  { key: "rest", raw: "<!-- … the rest of the page … -->" },
  { key: "menu", tag: "menu", open: ` class="share-menu"`, inner: "…" },
];

const placeMenu = `function placeMenu() {
  const r = button.getBoundingClientRect();
  menu.style.top = \`\${r.bottom + scrollY}px\`;
  menu.style.left = \`\${r.right - menu.offsetWidth + scrollX}px\`;
}
placeMenu();
addEventListener("resize", placeMenu);`;

const existingAdds: (Add & { title: string; body: string; flags?: string[]; del?: Code })[] = [
  {
    el: "btn", attr: "name", value: "--share",
    title: "Name the button",
    body: `<code>data-⚓️-name</code> makes it an anchor called <code>--share</code>. Names start with two dashes.`,
    flags: ["js"],
  },
  {
    el: "menu", attr: "to", value: "--share",
    title: "Point the menu at it, delete the script",
    body: `<code>data-⚓️-to</code> ties the menu to <code>--share</code> and takes it out of flow. With no edge set yet it stays where it would sit in flow, at the end of the page. The script can go.`,
    del: { lang: "js", code: placeMenu, caption: "place-menu.js: delete" },
  },
  {
    el: "menu", attr: "below", value: "",
    edges: { hot: ["top"], anchor: ["bottom"] },
    title: "Hang it below",
    body: `<code>data-⚓️-below</code> puts the menu's top edge on the button's bottom edge. No value needed: it reads <code>--share</code> from <code>data-⚓️-to</code>.`,
  },
  {
    el: "menu", attr: "align-trailing", value: "",
    edges: { hot: ["right"], anchor: ["right"] },
    title: "Line up the trailing edges",
    body: `<code>data-⚓️-align-trailing</code> matches the right edges, or the left ones in RTL. Back where the script put it, without the script.`,
  },
  {
    el: "menu", attr: "try", value: "flip-y",
    title: "Flip when there's no room",
    body: `<code>data-⚓️-try="flip-y"</code> lets the browser use the other side when the menu would overflow. Move the toolbar to the bottom and the menu opens above the button.`,
    flags: ["low"],
  },
];

function existing(): Track {
  const steps: Step[] = [
    {
      n: "Before",
      title: "A menu placed by script",
      body: `A button, a menu with <code>position: absolute</code>, and a script that measures the button and writes <code>top</code> and <code>left</code>. It runs on load and on resize; anything else that moves the button leaves the menu behind.`,
      code: [
        { lang: "html", code: markup(menuEls, []).code, caption: "index.html" },
        { lang: "js", code: placeMenu, caption: "place-menu.js" },
      ],
      state: {},
      flags: ["js"],
    },
    { ...install, state: {}, flags: ["js"] },
  ];
  existingAdds.forEach((a, i) => {
    const adds = existingAdds.slice(0, i + 1);
    steps.push({
      n: String(i + 1),
      chip: attrText(a),
      title: a.title,
      body: a.body,
      code: [{ lang: "html", ...markup(menuEls, adds) }],
      del: a.del,
      state: stateOf(adds),
      hot: a.el,
      edges: a.edges,
      flags: a.flags ?? [],
    });
  });
  return {
    id: "existing",
    label: "Existing project",
    anchor: "btn",
    heading: "Adopt it in an existing project: a share menu that a script used to place.",
    steps,
  };
}

// ---- Track 2: a small layout from scratch ---------------------------------
const shellEls: El[] = [
  { key: "nav", tag: "nav", open: ` class="side"`, inner: "…" },
  { key: "main", tag: "main", open: "", inner: "…" },
  { key: "load", tag: "div", open: ` class="loading"`, inner: "Loading…" },
];

const scratchAdds: (Add & { title: string; body: string })[] = [
  {
    el: "main", attr: "name", value: "--main",
    title: "Name the one block that stays in flow",
    body: `Start with plain blocks in source order. <code>main</code> stays in flow and becomes the anchor <code>--main</code>; the rest hang off it.`,
  },
  {
    el: "nav", attr: "before", value: "--main",
    edges: { hot: ["right"], anchor: ["left"] },
    title: "Put the nav before main",
    body: `<code>data-⚓️-before="--main"</code> puts the nav's trailing edge on main's leading edge. There's no <code>data-⚓️-to</code> here, so the anchor goes in the value. Main keeps a margin for it in your own CSS.`,
  },
  {
    el: "nav", attr: "stretch-y", value: "--main",
    edges: { hot: ["top", "bottom"], anchor: ["top", "bottom"] },
    title: "Make it as tall as main",
    body: `<code>data-⚓️-stretch-y="--main"</code> runs the nav from main's top edge to its bottom edge. Main grows, the nav grows with it.`,
  },
  {
    el: "load", attr: "fill", value: "--main",
    edges: { hot: ["top", "right", "bottom", "left"], anchor: ["top", "right", "bottom", "left"] },
    title: "Cover main while it loads",
    body: `<code>data-⚓️-fill="--main"</code> takes main's position and size on both axes. Same idea for overlays, highlights and drop zones.`,
  },
];

function scratch(): Track {
  const steps: Step[] = [{ ...install, state: {}, flags: [] }];
  scratchAdds.forEach((a, i) => {
    const adds = scratchAdds.slice(0, i + 1);
    steps.push({
      n: String(i + 1),
      chip: attrText(a),
      title: a.title,
      body: a.body,
      code: [{ lang: "html", ...markup(shellEls, adds) }],
      state: stateOf(adds),
      hot: a.el,
      edges: a.edges,
      flags: [],
    });
  });
  return {
    id: "scratch",
    label: "From scratch",
    anchor: "main",
    heading: "Lay out from scratch: a sidebar, a main column and a loading cover.",
    steps,
  };
}

export const tracks: Track[] = [existing(), scratch()];
