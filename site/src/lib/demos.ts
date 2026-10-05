// Live stages for the attribute reference. Each stage is a tiny scene built
// with the real library: an anchor named --a (scoped to the stage) and a
// target. Controls swap attributes on the target; nothing is positioned in
// JS. Attributes without a stage (they need a scroll container, a popover
// lifecycle or a whole page) link to the recipes that use them instead.
type Attrs = Record<string, string>;
export type Option = { label: string; attrs?: Attrs; style?: string; /** selector inside the stage, default the target */ on?: string };
export type Demo = {
  anchor?: boolean;
  /** anchor is large so inside alignment reads */
  big?: boolean;
  /** anchor sits low in the stage (collision demos) */
  low?: boolean;
  base: Attrs;
  style?: string;
  controls?: { label: string; options: Option[] }[];
  /** special scenes */
  kind?: "scope";
};

const P = "data-⚓️-";
const a = (o: Record<string, string>): Attrs => Object.fromEntries(Object.entries(o).map(([k, v]) => [P + k, v]));
const to = { to: "--a" };

const pins = ["pin-all", "pin-x", "pin-y", "pin-top", "pin-bottom", "pin-leading", "pin-trailing"];
const pinControl = { label: "Pin", options: pins.map((p) => ({ label: p.replace("pin-", ""), attrs: a({ [p]: "" }) })) };

const outside = (side: string) =>
  a({ ...to, [side]: "", [side === "above" || side === "below" ? "align-x" : "align-y"]: "center" });
const outsideControl = {
  label: "Edge",
  options: ["above", "below", "before", "after"].map((s) => ({ label: s, attrs: outside(s) })),
};

// Flush to one edge, centred on the other axis, so all four read apart.
const inside = (edge: string) =>
  a({ ...to, [edge]: "", [edge === "align-top" || edge === "align-bottom" ? "align-x" : "align-y"]: "center" });
const insideControl = {
  label: "Edge",
  options: ["align-top", "align-bottom", "align-leading", "align-trailing"].map((e) => ({ label: e.replace("align-", ""), attrs: inside(e) })),
};

const sideOpt = (s: string, extra: Record<string, string> = {}) => ({
  label: s,
  attrs: a({ ...to, side: s, [s === "above" || s === "below" ? "align-x" : "align-y"]: "center", ...extra }),
});

export const demos: Record<string, Demo> = {
  name: { base: a({ ...to, below: "", "align-leading": "" }) },
  to: { base: a({ ...to, below: "", "align-leading": "" }) },
  ...Object.fromEntries(pins.map((p) => [p, { anchor: false, base: a({ [p]: "" }), controls: [pinControl] }])),
  ...Object.fromEntries(["above", "below", "before", "after"].map((s) => [s, { base: outside(s), controls: [outsideControl] }])),
  side: {
    base: sideOpt("after").attrs,
    controls: [{ label: "data-⚓️-side", options: ["above", "below", "before", "after"].map((s) => sideOpt(s)) }],
  },
  ...Object.fromEntries(
    ["align-top", "align-bottom", "align-leading", "align-trailing"].map((e) => [e, { big: true, base: inside(e), controls: [insideControl] }]),
  ),
  "stretch-x": {
    base: a({ ...to, "stretch-x": "", below: "" }),
    controls: [{ label: "Axis", options: [{ label: "stretch-x", attrs: a({ ...to, "stretch-x": "", below: "" }) }, { label: "stretch-y", attrs: a({ ...to, "stretch-y": "", after: "" }) }] }],
  },
  "stretch-y": {
    base: a({ ...to, "stretch-y": "", after: "" }),
    controls: [{ label: "Axis", options: [{ label: "stretch-x", attrs: a({ ...to, "stretch-x": "", below: "" }) }, { label: "stretch-y", attrs: a({ ...to, "stretch-y": "", after: "" }) }] }],
  },
  fill: { big: true, base: a({ ...to, fill: "" }) },
  tween: {
    base: a({ ...to, side: "below", "align-x": "center", tween: "", transition: "morph" }),
    controls: [
      { label: "Side", options: [sideOpt("below", { tween: "", transition: "morph" }), sideOpt("above", { tween: "", transition: "morph" })] },
    ],
  },
  "sync-width": {
    base: a({ ...to, below: "", "align-leading": "", "sync-width": "" }),
    controls: [
      {
        label: "--⚓️-mult-x",
        options: [
          { label: "0.5", style: "--⚓️-mult-x: 0.5" },
          { label: "1", style: "--⚓️-mult-x: 1" },
          { label: "1.5", style: "--⚓️-mult-x: 1.5" },
        ],
      },
    ],
  },
  "sync-height": {
    base: a({ ...to, after: "", "align-top": "", "sync-height": "" }),
    controls: [
      {
        label: "--⚓️-offset-y",
        options: [
          { label: "0px", style: "--⚓️-offset-y: 0px" },
          { label: "24px", style: "--⚓️-offset-y: 24px" },
          { label: "-12px", style: "--⚓️-offset-y: -12px" },
        ],
      },
    ],
  },
  area: {
    base: a({ ...to, area: "bottom" }),
    controls: [{ label: "data-⚓️-area", options: ["top", "bottom", "leading", "trailing"].map((v) => ({ label: v, attrs: a({ ...to, area: v }) })) }],
  },
  "align-x": { base: a({ ...to, below: "", "align-x": "center" }) },
  "align-y": { base: a({ ...to, after: "", "align-y": "center" }) },
  "center-all": { base: a({ ...to, "center-all": "" }), big: true },
  "align-self": {
    base: a({ ...to, below: "", "stretch-x": "", "align-self": "center" }),
    controls: [{ label: "data-⚓️-align-self", options: ["start", "center", "end"].map((v) => ({ label: v, attrs: a({ ...to, below: "", "stretch-x": "", "align-self": v }) })) }],
  },
  try: {
    low: true,
    base: a({ ...to, below: "", "align-x": "center", try: "flip-y" }),
    controls: [
      {
        label: "Fallback",
        options: [
          { label: "flip-y", attrs: a({ ...to, below: "", "align-x": "center", try: "flip-y" }) },
          { label: "none", attrs: a({ ...to, below: "", "align-x": "center" }) },
        ],
      },
    ],
  },
  transition: {
    base: a({ ...to, side: "after", "align-y": "center", tween: "", transition: "glide" }),
    controls: [
      {
        label: "Side",
        options: ["before", "after"].map((s) => sideOpt(s, { tween: "", transition: "glide" })),
      },
    ],
  },
  "scope-name": {
    kind: "scope",
    base: a({ "scope-name": "--card" }),
    controls: [{ label: "Cards", options: [{ label: "scoped", on: ".st-card", attrs: a({ "scope-name": "--card" }) }, { label: "not scoped", on: ".st-card", attrs: {} }] }],
  },
  scope: {
    kind: "scope",
    base: a({ scope: "all" }),
    controls: [{ label: "Cards", options: [{ label: "scope=all", on: ".st-card", attrs: a({ scope: "all" }) }, { label: "not scoped", on: ".st-card", attrs: {} }] }],
  },
};
