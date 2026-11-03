// Constraints mode: the designer-tool overlay behind the header's
// "Constraints" button. Loaded on first press (Constraints.astro imports it
// dynamically), so a visitor who never presses it pays nothing.
//
// The split, on purpose:
// - Placement is the library. Every tag, connector, gap label, guide, ruler
//   mark and size readout is a data-⚓️-* element anchored to the page's own
//   boxes. To give them something to anchor to, each tracked box gets an
//   extra anchor name (--xr-t3, --xr-a2) on top of whatever it already has,
//   and the inspected box also gets --xr-hot: moving that one name is what
//   makes the guides and rulers glide from box to box (the same trick as the
//   header's nav underline).
// - Numbers are JS. getBoundingClientRect, read in one rAF after a scroll,
//   resize, mutation or running animation, and only while the mode is on.
//   The only geometry JS writes is a connector's length (--len).

const P = "data-⚓️-";
const SIDES = ["above", "below", "before", "after"] as const;
type Side = (typeof SIDES)[number];
const INSIDE = ["align-top", "align-bottom", "align-leading", "align-trailing", "stretch-x", "stretch-y", "fill", "sync-width", "sync-height"];
const DEFAULT_ONLY = ["area", "align-x", "align-y", "center-all", "align-self"];
const PINS = ["pin-all", "pin-x", "pin-y", "pin-top", "pin-bottom", "pin-leading", "pin-trailing"];
const PLACING = ["to", ...SIDES, "side", ...INSIDE, ...DEFAULT_ONLY, ...PINS];
const TARGET_SEL = PLACING.map((a) => `[${P}${a}]`).join(",");
const WATCH = [...PLACING, "name", "try", "tween", "scope"].map((a) => P + a).concat("hidden", "class");
const OPPOSITE: Record<Side, Side> = { above: "below", below: "above", before: "after", after: "before" };

interface Rel {
  anchorName: string | null; // null: a pin, against the containing block
  anchor: HTMLElement | null;
  attrs: string[]; // short names, e.g. "below", "stretch-x=--hero"
  side?: Side;
  conn?: HTMLElement;
  label?: HTMLElement;
  gap?: number;
}
interface Tgt {
  el: HTMLElement;
  n: number;
  name: string;
  rels: Rel[];
  tag: HTMLButtonElement;
  key: string;
  /** Set when an anchor is under inspection: the boxes that hang off it. */
  deps?: Tgt[];
}

let on = false;
let layer: HTMLElement;
let targets: Tgt[] = [];
let anchorIds = new Map<HTMLElement, number>();
let anchorTags = new Map<HTMLElement, HTMLElement>();
let savedName = new Map<HTMLElement, string>(); // inline anchor-name before we touched it
let savedScope = new Map<HTMLElement, string>();
let baseNames = new Map<HTMLElement, string[]>();
let hot: Tgt | null = null;
let pinned: Tgt | null = null;
let raf = 0;
let rescanT = 0;
let ro: ResizeObserver;
let mo: MutationObserver;
let hotUi: Record<string, HTMLElement> = {};
let panel: HTMLElement;
let status: HTMLElement;
let mqPhone: MediaQueryList;
const ac = { c: new AbortController() };

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const short = (attr: string) => attr.slice(P.length);
const px = (n: number) => `${Math.round(n)}`;

function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, text?: string) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (text != null) el.textContent = text;
  return el;
}
/** An overlay node: placed by the library, ignored by the outline styles and by assistive tech. */
function o(tag: keyof HTMLElementTagNameMap, cls: string, place: Record<string, string>, text?: string) {
  const attrs: Record<string, string> = { class: `xr-o ${cls}`, "data-xray-skip": "", "aria-hidden": "true" };
  for (const [k, v] of Object.entries(place)) attrs[k.startsWith("data-") ? k : P + k] = v;
  return h(tag as "div", attrs, text);
}

// ---------------------------------------------------------------------------
// Scan: which boxes are placed, by what, against which anchor.

function scopeHost(el: Element) {
  return el.parentElement?.closest<HTMLElement>(`[${P}scope="all"]`) ?? null;
}

/** The element a name resolves to for this target: the last one before it in
    tree order (what anchor() picks), inside the same anchor-scope: all. */
function resolve(name: string, from: HTMLElement): HTMLElement | null {
  const host = scopeHost(from);
  const all = [...document.querySelectorAll<HTMLElement>(`[${P}name="${CSS.escape(name)}"]`)].filter(
    (c) => c !== from && !c.closest(".xr-o") && (host ? host.contains(c) : !scopeHost(c)),
  );
  const before = all.filter((c) => c.compareDocumentPosition(from) & Node.DOCUMENT_POSITION_FOLLOWING);
  return before.at(-1) ?? all.at(-1) ?? null;
}

function describe(el: HTMLElement) {
  const label = el.dataset.xrayLabel?.split(" · ")[0];
  if (label) return label;
  const name = el.getAttribute(P + "name");
  if (name) return name;
  const cls = [...el.classList].find((c) => !c.startsWith("astro-") && !c.startsWith("shell"));
  const text = el.textContent?.trim().replace(/\s+/g, " ") ?? "";
  return el.localName + (cls ? `.${cls}` : "") + (text && text.length <= 18 ? ` "${text}"` : "");
}

function relsOf(el: HTMLElement): Rel[] {
  const def = el.getAttribute(P + "to") || null;
  const groups = new Map<string | null, Rel>();
  const rel = (name: string | null) => {
    if (!groups.has(name)) groups.set(name, { anchorName: name, anchor: null, attrs: [] });
    return groups.get(name)!;
  };
  for (const { name: attr, value } of [...el.attributes]) {
    if (!attr.startsWith(P)) continue;
    const a = short(attr);
    if (a === "to") { rel(value); continue; }
    if (PINS.includes(a)) { rel(null).attrs.push(a); continue; }
    const named = value.startsWith("--") && !DEFAULT_ONLY.includes(a);
    const anchor = named ? value : def;
    if ((SIDES as readonly string[]).includes(a)) {
      const r = rel(anchor); r.side ??= a as Side; r.attrs.push(named ? `${a}=${value}` : a);
    } else if (a === "side" && (SIDES as readonly string[]).includes(value)) {
      const r = rel(anchor); r.side ??= value as Side; r.attrs.push(`side=${value}`);
    } else if (INSIDE.includes(a) || DEFAULT_ONLY.includes(a)) {
      rel(anchor).attrs.push(value ? `${a}=${value}` : a);
    } else if (["try", "try-order", "tween", "transition", "visibility", "morph-from"].includes(a)) {
      rel(def).attrs.push(value ? `${a}=${value}` : a);
    }
  }
  for (const r of groups.values()) if (r.anchorName) r.anchor = resolve(r.anchorName, el);
  return [...groups.values()].filter((r) => r.attrs.length || r.anchorName);
}

function tracked(el: HTMLElement) {
  return (
    // data-xray-skip is per element (the article skips its own outline, not
    // the demos inside it); popovers are in the top layer, out of reach.
    !el.hasAttribute("data-xray-skip") &&
    !el.closest(".xr-o, [popover], dialog") &&
    el.checkVisibility() &&
    el.getClientRects().length > 0
  );
}

// ---------------------------------------------------------------------------
// Anchor names. Every element keeps the names it already had and gains ours.

function writeNames(el: HTMLElement) {
  const names = [...(baseNames.get(el) ?? [])];
  const t = targets.find((t) => t.el === el);
  if (t) names.push(`--xr-t${t.n}`);
  if (anchorIds.has(el)) names.push(`--xr-a${anchorIds.get(el)}`);
  if (hot?.el === el) names.push("--xr-hot");
  el.style.anchorName = names.join(", ");
}

function adopt(el: HTMLElement) {
  if (savedName.has(el)) return;
  savedName.set(el, el.style.anchorName);
  el.style.anchorName = "";
  const cur = getComputedStyle(el).anchorName;
  baseNames.set(el, cur && cur !== "none" ? cur.split(",").map((s) => s.trim()) : []);
}

/** anchor-scope: all would hide our --xr-* names from the overlay layer.
    Narrow it to exactly the names the subtree defines: same behaviour for
    the demo, and ours can get out. */
function openScopes() {
  document.querySelectorAll<HTMLElement>(`[${P}scope="all"]`).forEach((host) => {
    if (!savedScope.has(host)) savedScope.set(host, host.style.getPropertyValue("anchor-scope"));
    const names = new Set([...host.querySelectorAll(`[${P}name]`)].map((n) => n.getAttribute(P + "name")!).filter((n) => n.startsWith("--")));
    host.style.setProperty("anchor-scope", names.size ? [...names].join(", ") : "none");
  });
}

// ---------------------------------------------------------------------------
// Build the overlay.

function tagPlacement(t: HTMLElement): Record<string, string> {
  const cs = getComputedStyle(t);
  const r = t.getBoundingClientRect();
  if (cs.position === "fixed") return { below: "", "align-leading": "", "data-under": "ruler" };
  const docTop = r.top + scrollY;
  if (docTop < 40) return { "align-top": "", "align-leading": "", "data-under": "bar" };
  return { above: "", "align-leading": "" };
}

function build() {
  const prevHot = hot?.key;
  const prevPin = pinned?.key;
  teardownNodes();

  const els = [...document.querySelectorAll<HTMLElement>(TARGET_SEL)].filter(tracked);
  els.forEach(adopt);
  targets = els.map((el, i) => ({ el, n: i + 1, name: describe(el), rels: relsOf(el), tag: null!, key: "" }));
  anchorIds = new Map();
  for (const t of targets) {
    t.key = `${t.n}|${t.name}|${t.rels.map((r) => r.attrs.join(" ")).join(";")}`;
    for (const r of t.rels) if (r.anchor && !anchorIds.has(r.anchor)) {
      adopt(r.anchor);
      anchorIds.set(r.anchor, anchorIds.size + 1);
    }
  }
  anchorHots.clear();
  const byKey = (k?: string) => targets.find((t) => t.key === k) ?? [...anchorIds.keys()].map(anchorHot).find((a) => a.key === k) ?? null;
  hot = byKey(prevHot);
  pinned = byKey(prevPin);
  if (pinned) hot = pinned;
  openScopes();
  [...savedName.keys()].forEach(writeNames);

  const frag = document.createDocumentFragment();
  let c = 0;
  for (const t of targets) {
    for (const r of t.rels) {
      if (!r.side || !r.anchor) continue;
      c++;
      const vertical = r.side === "above" || r.side === "below";
      // Main axis from the anchor's edge (the library), length measured (JS).
      // Cross axis: stretched over the target, the line drawn down the
      // middle, or over the anchor when the target is a tween (anchor()
      // reads layout boxes, and a tween sits off its box). Insets only, no
      // anchor-center: that clamps to the containing block, and the landing
      // page's body is only as tall as the hero.
      const cross = t.el.hasAttribute(P + "tween") ? `--xr-a${anchorIds.get(r.anchor)}` : `--xr-t${t.n}`;
      r.conn = o("div", `xr-conn xr-${r.side}`, {
        to: cross,
        [r.side]: `--xr-a${anchorIds.get(r.anchor)}`,
        [vertical ? "stretch-x" : "stretch-y"]: "",
        name: `--xr-c${c}`,
      });
      r.conn.dataset.t = String(t.n);
      r.label = o("span", `xr-gap ${vertical ? "xr-gap-v" : "xr-gap-h"}`, { to: `--xr-c${c}`, fill: "" });
      r.label.append(h("span"));
      r.label.dataset.t = String(t.n);
      frag.append(r.conn, r.label);
    }
    const broken = t.rels.some((r) => r.anchorName && !r.anchor);
    const fixed = getComputedStyle(t.el).position === "fixed";
    const tag = o("button", `xr-tag${fixed ? " xr-fixed" : ""}`, { to: `--xr-t${t.n}`, ...tagPlacement(t.el) }) as HTMLButtonElement;
    tag.type = "button";
    tag.tabIndex = -1;
    tag.dataset.t = String(t.n);
    if (broken) tag.dataset.broken = "";
    if (t.el.dataset.xrayLabel) tag.dataset.region = "";
    const attrs = [...t.el.attributes].filter((a) => a.name.startsWith(P) && a.name !== P + "name").map((a) => (a.value ? `${short(a.name)}=${a.value}` : short(a.name)));
    tag.append(h("b", {}, String(t.n)), h("span", { class: "xr-tag-name" }, broken ? `${t.name} ⚠` : t.name), h("span", { class: "xr-tag-attrs" }, attrs.join(" ")));
    t.tag = tag;
    frag.append(tag);
  }
  for (const [el, id] of anchorIds) {
    const tag = o("span", "xr-atag", { to: `--xr-a${id}`, "align-top": "", "align-trailing": "" });
    tag.dataset.a = String(id);
    const r = el.getBoundingClientRect();
    if (r.top + scrollY < 40) tag.dataset.underBar = "";
    if (el.dataset.xrayLabel || el.classList.contains("shell-main")) tag.dataset.region = "";
    tag.append(h("i", {}, "⚓"), h("span", {}, baseNames.get(el)?.join(", ") || el.getAttribute(P + "name") || ""));
    anchorTags.set(el, tag);
    frag.append(tag);
  }
  layer.append(frag);

  ro.disconnect();
  for (const el of savedName.keys()) ro.observe(el);
  panel.querySelector("[data-xr-sum]")!.textContent = summaryText();
  setHot(hot, true);
  schedule();
}

function summaryText() {
  const rels = targets.reduce((n, t) => n + t.rels.length, 0);
  return `${targets.length} boxes placed by ${anchorIds.size} anchors · ${rels} relationships`;
}

function buildHotUi() {
  // One set, re-aimed by moving the --xr-hot name. Fixed, so the guides span
  // the viewport and the size readout flips against it.
  const g = (cls: string, place: Record<string, string>) => o("div", `xr-fixed xr-guide ${cls}`, { to: "--xr-hot", transition: "glide", ...place });
  hotUi = {
    top: g("xr-h", { "align-top": "", "pin-x": "" }),
    bottom: g("xr-h", { "align-bottom": "", "pin-x": "" }),
    left: g("xr-v", { "align-leading": "", "pin-y": "" }),
    right: g("xr-v", { "align-trailing": "", "pin-y": "" }),
    rx: o("div", "xr-fixed xr-rmark xr-rmark-x", { to: "--xr-hot", "stretch-x": "", transition: "glide" }),
    ry: o("div", "xr-fixed xr-rmark xr-rmark-y", { to: "--xr-hot", "stretch-y": "", transition: "glide" }),
    size: o("div", "xr-fixed xr-size", { to: "--xr-hot", above: "", "align-trailing": "", try: "flip-y", transition: "glide" }),
  };
  hotUi.rx.append(h("span"), h("span"));
  hotUi.ry.append(h("span"), h("span"));
  const rulers = h("div", { class: "xr-rulers", "aria-hidden": "true", "data-xray-skip": "" });
  rulers.append(h("div", { class: "xr-ruler xr-ruler-x" }), h("div", { class: "xr-ruler xr-ruler-y" }));
  layer.append(rulers, ...Object.values(hotUi));
  drawRulerNumbers();
}

function drawRulerNumbers() {
  const [x, y] = layer.querySelectorAll<HTMLElement>(".xr-ruler");
  if (!x) return;
  x.replaceChildren(...Array.from({ length: Math.ceil(innerWidth / 100) }, (_, i) => h("span", { style: `--at:${i * 100}px` }, String(i * 100))));
  y.replaceChildren(...Array.from({ length: Math.ceil(innerHeight / 100) }, (_, i) => h("span", { style: `--at:${i * 100}px` }, String(i * 100))));
}

function teardownNodes() {
  layer?.querySelectorAll(".xr-conn, .xr-gap, .xr-tag, .xr-atag").forEach((n) => n.remove());
  anchorTags = new Map();
  for (const [el, v] of savedName) el.style.anchorName = v;
  savedName = new Map();
  baseNames = new Map();
  document.querySelectorAll("[data-xray-hot]").forEach((n) => n.removeAttribute("data-xray-hot"));
}

// ---------------------------------------------------------------------------
// Hover, focus, pin.

function setHot(t: Tgt | null, force = false) {
  if (pinned && t !== pinned && !force) t = pinned;
  if (t === hot && !force) return;
  const prev = hot;
  hot = t;
  if (prev && prev !== t) writeNames(prev.el);
  if (t) writeNames(t.el);
  document.querySelectorAll("[data-xray-hot]").forEach((n) => n.removeAttribute("data-xray-hot"));
  layer.querySelectorAll("[data-hot]").forEach((n) => n.removeAttribute("data-hot"));
  document.documentElement.toggleAttribute("data-xray-focus", !!t);
  document.documentElement.toggleAttribute("data-xray-pinned", !!pinned);
  if (t?.deps) {
    t.el.setAttribute("data-xray-hot", "anchor");
    anchorTags.get(t.el)?.setAttribute("data-hot", "");
    for (const d of t.deps) {
      d.el.setAttribute("data-xray-hot", "");
      layer.querySelectorAll(`[data-t="${d.n}"]`).forEach((n) => n.setAttribute("data-hot", ""));
    }
  } else if (t) {
    t.el.setAttribute("data-xray-hot", "");
    layer.querySelectorAll(`[data-t="${t.n}"]`).forEach((n) => n.setAttribute("data-hot", ""));
    for (const r of t.rels) if (r.anchor) {
      r.anchor.setAttribute("data-xray-hot", "anchor");
      anchorTags.get(r.anchor)?.setAttribute("data-hot", "");
    }
  }
  renderInspector();
  schedule();
}

const anchorHots = new Map<HTMLElement, Tgt>();
function anchorHot(el: HTMLElement): Tgt {
  if (!anchorHots.has(el)) {
    const deps = targets.filter((t) => t.rels.some((r) => r.anchor === el));
    anchorHots.set(el, { el, n: 0, name: baseNames.get(el)?.join(", ") || describe(el), rels: [], tag: null!, key: `a${anchorIds.get(el)}`, deps });
  }
  return anchorHots.get(el)!;
}

function targetFrom(node: EventTarget | null): Tgt | null {
  let el = node instanceof Element ? node : null;
  const tagT = el?.closest<HTMLElement>(".xr-tag")?.dataset.t;
  if (tagT) return targets[+tagT - 1] ?? null;
  // The header is chrome you reach for (the Constraints button lives in
  // it): it's inspected from its tag or the keyboard, not by passing over.
  if (el?.closest(".shell-header")) return null;
  while (el) {
    const t = targets.find((t) => t.el === el);
    if (t) return t;
    // An anchor stands in for what hangs off it, except <main>: it holds
    // everything, so hovering it would always inspect the footer.
    if (anchorIds.has(el as HTMLElement) && !el.classList.contains("shell-main")) return anchorHot(el as HTMLElement);
    el = el.parentElement;
  }
  return null;
}

function step(d: number) {
  if (!targets.length) return;
  const i = pinned ? targets.indexOf(pinned) : hot ? targets.indexOf(hot) : d > 0 ? -1 : 0;
  const next = targets[(i + d + targets.length) % targets.length];
  pin(next, true);
}

function pin(t: Tgt | null, announce = false) {
  pinned = t;
  setHot(t, true);
  if (t && announce) {
    status.textContent = t.deps
      ? `Pinned anchor ${t.name}, ${t.deps.length} boxes hang off it`
      : `Pinned ${t.n} of ${targets.length}: ${t.name}, ${t.rels.map((r) => r.attrs.join(" ")).join("; ")}`;
    if (!reduced()) t.el.scrollIntoView({ block: "nearest", behavior: "smooth" });
    else t.el.scrollIntoView({ block: "nearest" });
  }
}

// ---------------------------------------------------------------------------
// Measure (rAF, only while on, only when something moved).

function schedule() {
  if (!on || raf) return;
  raf = requestAnimationFrame(frame);
  // rAF doesn't fire in a hidden or occluded window; measure anyway so the
  // overlay is right the moment it's seen.
  if (document.hidden) setTimeout(() => raf && (cancelAnimationFrame(raf), frame()), 100);
}

function gapOf(side: Side, t: DOMRect, a: DOMRect) {
  return side === "below" ? t.top - a.bottom : side === "above" ? a.top - t.bottom : side === "after" ? t.left - a.right : a.left - t.right;
}

function frame() {
  raf = 0;
  if (!on) return;
  // Reads first, then writes: one layout per frame.
  const reads = targets.map((t) => ({ t, r: t.el.getBoundingClientRect(), a: t.rels.map((r) => r.anchor?.getBoundingClientRect()) }));
  for (const { t, r, a } of reads) {
    t.rels.forEach((rel, i) => {
      if (!rel.conn || !a[i]) return;
      // A data-⚓️-try fallback can put the box on the other side: follow it,
      // by re-aiming the connector's own attribute.
      let side = rel.side!;
      if (t.el.hasAttribute(P + "try") && gapOf(side, r, a[i]!) < -0.5 && gapOf(OPPOSITE[side], r, a[i]!) >= -0.5) side = OPPOSITE[side];
      const shown = rel.conn.dataset.side ?? rel.side!;
      if (side !== shown) {
        const name = rel.conn.getAttribute(P + shown)!;
        rel.conn.removeAttribute(P + shown);
        rel.conn.setAttribute(P + side, name);
        rel.conn.classList.replace(`xr-${shown}`, `xr-${side}`);
        rel.conn.dataset.side = side;
        rel.label!.toggleAttribute("data-flipped", side !== rel.side);
      }
      const gap = gapOf(side, r, a[i]!);
      if (gap === rel.gap) return;
      rel.gap = gap;
      rel.conn.style.setProperty("--len", `${Math.max(0, gap)}px`);
      rel.label!.firstChild!.textContent = px(gap);
      rel.conn.toggleAttribute("data-overlap", gap < -0.5);
      rel.label!.toggleAttribute("data-overlap", gap < -0.5);
    });
  }
  if (hot) {
    const r = reads.find((x) => x.t === hot)?.r ?? hot.el.getBoundingClientRect();
    if (hotUi.size) {
      hotUi.size.textContent = `${px(r.width)} × ${px(r.height)}`;
      const [x0, x1] = hotUi.rx.children;
      x0.textContent = px(r.left); x1.textContent = px(r.right);
      const [y0, y1] = hotUi.ry.children;
      y0.textContent = px(r.top); y1.textContent = px(r.bottom);
    }
    renderMeasures(r);
  }
  if (!document.hidden && document.getAnimations().some((an) => an.playState === "running")) schedule();
}

// ---------------------------------------------------------------------------
// Inspector panel.

function fallbackOf(t: Tgt, r: DOMRect) {
  const fb = getComputedStyle(t.el).positionTryFallbacks;
  if (!fb || fb === "none") return "none declared";
  const rel = t.rels.find((x) => x.side && x.anchor);
  if (!rel) return `${fb} (declared)`;
  const a = rel.anchor!.getBoundingClientRect();
  const holds = (s: Side) => gapOf(s, r, a) >= -1;
  if (holds(rel.side!)) return `${fb} · none active, as written`;
  if (holds(OPPOSITE[rel.side!])) return `${rel.side === "above" || rel.side === "below" ? "flip-block" : "flip-inline"} active`;
  return `${fb} · resolved by the engine`;
}

function cbRect(el: HTMLElement) {
  if (getComputedStyle(el).position === "fixed") return { r: new DOMRect(0, 0, innerWidth, innerHeight), name: "viewport" };
  const p = (el.offsetParent as HTMLElement) ?? document.body;
  return { r: p.getBoundingClientRect(), name: describe(p) };
}

let lastMeasure = "";
function renderMeasures(r: DOMRect) {
  if (!hot) return;
  const t = hot;
  const cs = getComputedStyle(t.el);
  const rows: [string, string][] = [
    ["size", `${px(r.width)} × ${px(r.height)}`],
    ["inset", ["top", "right", "bottom", "left"].map((k) => `${k[0]} ${px(parseFloat(cs.getPropertyValue(k)) || 0)}`).join("  ")],
  ];
  for (const d of t.deps ?? []) {
    const dr = d.el.getBoundingClientRect();
    for (const rel of d.rels) if (rel.anchor === t.el)
      rows.push([`${d.n} ${d.name}`, rel.side ? `${rel.side} · gap ${px(gapOf(rel.side, dr, r))}px` : rel.attrs.join(" ")]);
  }
  for (const rel of t.rels) {
    if (!rel.anchorName) {
      const cb = cbRect(t.el);
      rows.push([`pin → ${cb.name}`, `t ${px(r.top - cb.r.top)}  r ${px(cb.r.right - r.right)}  b ${px(cb.r.bottom - r.bottom)}  l ${px(r.left - cb.r.left)}`]);
    } else if (!rel.anchor) {
      rows.push([rel.anchorName, "unresolved: nothing here has that name"]);
    } else if (rel.side) {
      rows.push([`${rel.side} ${rel.anchorName}`, `gap ${px(gapOf(rel.side, r, rel.anchor.getBoundingClientRect()))}px`]);
    } else {
      const a = rel.anchor.getBoundingClientRect();
      rows.push([`inside ${rel.anchorName}`, `t ${px(r.top - a.top)}  r ${px(a.right - r.right)}  b ${px(a.bottom - r.bottom)}  l ${px(r.left - a.left)}`]);
    }
  }
  if (!t.deps) rows.push(["@position-try", fallbackOf(t, r)]);
  const sig = rows.flat().join("|");
  if (sig === lastMeasure) return;
  lastMeasure = sig;
  const dl = panel.querySelector("[data-xr-measures]")!;
  dl.replaceChildren(...rows.flatMap(([k, v]) => [h("dt", {}, k), h("dd", {}, v)]));
}

function renderInspector() {
  const box = panel.querySelector<HTMLElement>("[data-xr-inspect]")!;
  const t = hot;
  box.toggleAttribute("data-empty", !t);
  panel.querySelector("[data-xr-pos]")!.textContent = t && !t.deps ? `${t.n} / ${targets.length}` : `– / ${targets.length}`;
  panel.querySelector<HTMLButtonElement>("[data-xr-unpin]")!.hidden = !pinned;
  lastMeasure = "";
  if (!t) return;
  box.querySelector("[data-xr-title]")!.replaceChildren(h("b", {}, t.deps ? "⚓" : String(t.n)), document.createTextNode(` ${t.name}`), ...(pinned ? [h("span", { class: "xr-pinned" }, "pinned")] : []));
  const code = box.querySelector("[data-xr-attrs]")!;
  code.replaceChildren(
    ...[...t.el.attributes]
      .filter((a) => a.name.startsWith(P))
      .map((a) => h("code", {}, a.value === "" ? a.name : `${a.name}="${a.value}"`)),
  );
  const anchors = box.querySelector("[data-xr-anchors]")!;
  anchors.replaceChildren(
    ...(t.deps ? [h("li", {}, `anchor for ${t.deps.length} ${t.deps.length === 1 ? "box" : "boxes"}`)] : []),
    ...t.rels.map((r) =>
      h("li", {}, r.anchorName ? `${r.anchorName} → ${r.anchor ? `<${r.anchor.localName}> ${describe(r.anchor)}` : "not found"}${r.side ? ` · ${r.side}` : ""}` : `containing block · ${r.attrs.join(" ")}`),
    ),
  );
}

// ---------------------------------------------------------------------------
// Lifecycle.

function onKey(e: KeyboardEvent) {
  if (e.key === "Escape") {
    if (pinned) { pin(null); status.textContent = "Unpinned"; e.preventDefault(); }
    return;
  }
  const typing = (e.target as Element).closest?.("input, textarea, select, [contenteditable]");
  if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === "]") { step(1); e.preventDefault(); }
  if (e.key === "[") { step(-1); e.preventDefault(); }
}

function dockPanel() {
  // Phones: the inspector docks to the bottom of the viewport instead of
  // hanging off the button. Same element; the attributes are the state.
  const phone = mqPhone.matches;
  for (const a of ["to", "below", "align-trailing", "morph-from", "pin-bottom", "pin-x"]) panel.removeAttribute(P + a);
  const set = (...names: string[]) => names.forEach((a) => panel.setAttribute(P + a, a === "to" ? "--xray-btn" : ""));
  if (phone) set("pin-bottom", "pin-x");
  else set("to", "below", "align-trailing", "morph-from");
}

export function start(opts: { panel: HTMLElement; status: HTMLElement }) {
  if (on) return;
  on = true;
  panel = opts.panel;
  status = opts.status;
  const sig = (ac.c = new AbortController()).signal;
  const placeable = CSS.supports("anchor-name: attr(data-x type(<custom-ident>))");

  if (leaveT) finishLeave();
  layer = h("div", { class: "xr-layer", "aria-hidden": "true", "data-xray-skip": "" });
  if (!placeable) layer.dataset.static = "";
  // Fade in once; rebuilds (a demo changing side) swap nodes without a flash.
  layer.dataset.entering = "";
  setTimeout(() => delete layer.dataset.entering, 400);
  document.body.append(layer);
  ro = new ResizeObserver(schedule);
  mo = new MutationObserver((list) => {
    // Ours, or a box the reveal skips (scroll spy and the copy toast move
    // names on those constantly): nothing to rebuild.
    const quiet = (m: MutationRecord) => {
      const el = m.target as Element;
      return !!el.closest?.(".xr-o, .xr-layer, .xr-panel") || (m.type === "attributes" && el.hasAttribute?.("data-xray-skip"));
    };
    if (list.every(quiet)) return;
    clearTimeout(rescanT);
    rescanT = window.setTimeout(build, 80);
  });
  mo.observe(document.body, { attributes: true, attributeFilter: WATCH, subtree: true, childList: true });

  mqPhone = matchMedia("(max-width: 30rem)");
  dockPanel();
  mqPhone.addEventListener("change", dockPanel, { signal: sig });

  hotUi = {};
  if (placeable) buildHotUi();
  build();

  addEventListener("scroll", schedule, { passive: true, capture: true, signal: sig });
  addEventListener("resize", () => { schedule(); drawRulerNumbers(); clearTimeout(rescanT); rescanT = window.setTimeout(build, 150); }, { signal: sig });
  document.addEventListener("transitionrun", schedule, { signal: sig });
  document.addEventListener("animationstart", schedule, { signal: sig });
  document.addEventListener("pointerover", (e) => { if (!(e.target as Element).closest?.(".xr-panel")) setHot(targetFrom(e.target)); }, { signal: sig });
  document.addEventListener("focusin", (e) => { if (!(e.target as Element).closest(".xr-panel, .xray-btn")) { const t = targetFrom(e.target); if (t) setHot(t); } }, { signal: sig });
  document.addEventListener("click", (e) => {
    if (!(e.target as Element).closest(".xr-tag")) return;
    const t = targetFrom(e.target);
    pin(pinned === t ? null : t);
  }, { signal: sig });
  document.addEventListener("keydown", onKey, { signal: sig });
  panel.querySelector("[data-xr-prev]")!.addEventListener("click", () => step(-1), { signal: sig });
  panel.querySelector("[data-xr-next]")!.addEventListener("click", () => step(1), { signal: sig });
  panel.querySelector("[data-xr-unpin]")!.addEventListener("click", () => { pin(null); status.textContent = "Unpinned"; }, { signal: sig });
  panel.showPopover();
  status.textContent = `Constraints on. ${summaryText()}. Press ] and [ to step through them.`;
}

let leaveT = 0;
function finishLeave() {
  clearTimeout(leaveT);
  leaveT = 0;
  teardownNodes();
  for (const [host, v] of savedScope) host.style.setProperty("anchor-scope", v);
  savedScope = new Map();
  targets = [];
  layer?.remove();
}

export function stop() {
  if (!on) return;
  on = false;
  ac.c.abort();
  cancelAnimationFrame(raf); raf = 0;
  clearTimeout(rescanT);
  ro?.disconnect();
  mo?.disconnect();
  pinned = null;
  hot = null;
  document.documentElement.removeAttribute("data-xray-focus");
  document.documentElement.removeAttribute("data-xray-pinned");
  if (panel.matches(":popover-open")) panel.hidePopover();
  status.textContent = "Constraints off";
  // Let the overlay fade on its anchors, then take the names back.
  layer.dataset.leaving = "";
  leaveT = window.setTimeout(finishLeave, reduced() ? 0 : 220);
}
