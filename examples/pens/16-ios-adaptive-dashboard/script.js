// State only. JS decides the trait collection (compact vs regular) and swaps
// which constraint set is active — like traitCollectionDidChange activating one
// NSLayoutConstraint array and deactivating another. Positions and sizes all come
// from data-⚓️-* attributes; nothing here measures or places a view.
const S = "data-⚓️-";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const stage = $(".stage");
const app = $(".app");
const pane = $(".pane");
const cards = $$(".card");
const inspector = $("#inspector");
const list = $(".ix-list");
const sheet = $(".sheet");
const reduce = matchMedia("(prefers-reduced-motion: reduce)");

const state = { size: "auto", device: "fill", dt: 0 };
const SIZES = ["auto", "compact", "regular"];
const DEVICES = ["fill", "portrait", "landscape"];
const DT = [["Default", 1], ["Large", 1.18], ["AX1", 1.4]];

const attr = (el, name, value) =>
  value == null || value === false ? el.removeAttribute(S + name) : el.setAttribute(S + name, value === true ? "" : value);

/* ---------- the two constraint sets ---------- */
function activateConstraints(regular) {
  for (const card of cards) {
    const after = regular && card.dataset.regular === "after";
    attr(card, "side", after ? "after" : "below");      // top = prev.bottom + 8   |  leading = prev.trailing + 8
    attr(card, "align-top", after);                      //                          top = prev.top
    attr(card, "sync-height", after);                    //                          height = prev.height
    attr(card, "align-leading", after ? null : "--readable"); // leading = readable.leading
  }
}

function traits() {
  const sidebar = state.device === "fill" && app.clientWidth >= 1000;
  app.toggleAttribute("data-sidebar", sidebar);
  const auto = pane.clientWidth >= 600 ? "regular" : "compact";
  const h = pane.clientHeight >= 500 ? "regular" : "compact";
  return { sidebar, w: state.size === "auto" ? auto : state.size, h, auto };
}

function update() {
  const t = traits();
  if (app.dataset.sizeClass !== t.w) {
    app.dataset.sizeClass = t.w;
    activateConstraints(t.w === "regular");
  }
  app.dataset.vsize = t.h;
  if (sheet.open) layoutSheet();

  const sc = $("#sizeclass span");
  sc.textContent = state.size === "auto" ? `Auto · ${t.auto === "regular" ? "R" : "C"}` : state.size[0].toUpperCase() + state.size.slice(1);
  $("#sizeclass").setAttribute("aria-label", `Size class: ${state.size} (${t.w} width)`);
  $("#rotate span").textContent = { fill: "Fill", portrait: "Portrait", landscape: "Landscape" }[state.device];
  $("#rotate").setAttribute("aria-label", `Device: ${state.device}`);
  $("#dt .dt-label").textContent = DT[state.dt][0];

  const code = `w${t.w[0].toUpperCase()} h${t.h[0].toUpperCase()}`;
  $(".traits").textContent = `${code} · ${pane.clientWidth}×${pane.clientHeight}`;
  $(".caption").textContent =
    `iPhone · ${state.device} · ${code} · ${t.w === "regular" ? "2-up cards" : "1-up stack"}`;
  if (inspector.matches(":popover-open")) renderInspector();
}

new ResizeObserver(update).observe(app);
addEventListener("resize", () => {
  if (innerWidth < 900 && state.device !== "fill") setDevice("fill");
requestAnimationFrame(() => requestAnimationFrame(() => app.removeAttribute("data-booting")));
});

/* ---------- controls ---------- */
function setDevice(d) {
  state.device = d;
  stage.dataset.device = d;
  const land = d === "landscape";
  stage.dataset.orient = land ? "landscape" : "portrait";
  // Dynamic Island: centerX + top in portrait, leading + centerY in landscape
  const island = $(".island");
  attr(island, "align-top", !land);
  attr(island, "align-x", land ? null : "center");
  attr(island, "align-leading", land);
  attr(island, "align-y", land ? "center" : null);
  update();
}

$("#sizeclass").addEventListener("click", () => {
  state.size = SIZES[(SIZES.indexOf(state.size) + 1) % SIZES.length];
  update();
});
$("#rotate").addEventListener("click", () => setDevice(DEVICES[(DEVICES.indexOf(state.device) + 1) % DEVICES.length]));
$("#dt").addEventListener("click", () => {
  state.dt = (state.dt + 1) % DT.length;
  document.documentElement.style.setProperty("--dt-scale", DT[state.dt][1]);
  update();
});
$("#inspect").addEventListener("click", () => toggleInspector());
addEventListener("keydown", (e) => {
  if (e.key === "Escape" && inspector.matches(":popover-open")) toggleInspector(false);
});

function toggleInspector(force) {
  const open = force ?? !inspector.matches(":popover-open");
  app.classList.toggle("xray", open);
  $("#inspect").setAttribute("aria-pressed", open);
  if (open) {
    renderInspector();
    inspector.showPopover();
  } else {
    inspector.hidePopover();
    clearHighlight();
  }
}

// sidebar: jump to a card
$(".sidebar").addEventListener("click", (e) => {
  const item = e.target.closest(".side-item");
  if (!item) return;
  $$(".side-item").forEach((b) => b.classList.toggle("is-current", b === item));
  const behavior = reduce.matches ? "auto" : "smooth";
  if (item.dataset.go === "top") $(".scroller").scrollTo({ top: 0, behavior });
  else document.getElementById(item.dataset.go).scrollIntoView({ block: "start", behavior });
});

/* ---------- detail sheet ---------- */
function layoutSheet() {
  const regular = app.dataset.sizeClass === "regular";
  sheet.dataset.style = regular ? "form" : "bottom";
  attr(sheet, "align-bottom", !regular); // bottom sheet: bottom = view.bottom, leading/trailing = view
  attr(sheet, "stretch-x", !regular);
  attr(sheet, "center-all", regular);    // form sheet: centerX/centerY = view
  attr(sheet, "sync-height", true);      // height = 0.72 × view.height (0.8 for form sheets)
}

pane.addEventListener("click", (e) => {
  const hit = e.target.closest(".card-hit");
  if (!hit) return;
  const card = hit.closest(".card");
  layoutSheet();
  attr(sheet, "morph-from", card.getAttribute(S + "name")); // grow out of the tapped card
  $("#sheet-title").textContent = card.querySelector(".card-title").textContent;
  const body = card.querySelector(".card-body").cloneNode(true);
  const rows = [["Daily Average", "Last 7 days"], ["Show All Data", "›"], ["Data Sources & Access", "›"], ["Add to Favourites", "★"]];
  const group = document.createElement("ul");
  group.className = "group";
  group.innerHTML = rows.map(([a, b]) => `<li><span>${a}</span><span>${b}</span></li>`).join("");
  $(".sheet-content").replaceChildren(body, group);
  sheet.style.setProperty("--tint", card.style.getPropertyValue("--tint"));
  sheet.showModal();
});

/* ---------- constraints inspector (reads the live attributes) ---------- */
const GUIDES = { "--readable": "readableContentGuide", "--margins": "layoutMarginsGuide", "--safe": "safeAreaLayoutGuide", "--pane": "view", "--screen": "window" };

function resolve(from, name) {
  const scope = from.closest(`[${S}scope]`);
  return (scope && scope.querySelector(`[${S}name="${name}"]`)) || document.querySelector(`[${S}name="${name}"]`);
}
function labelOf(from, name) {
  const el = resolve(from, name);
  if (el?.dataset.ix) return el.dataset.ix;
  if (GUIDES[name]) return GUIDES[name];
  const card = from.closest(".card");
  const prefix = card ? card.dataset.ix.replace(/Card$/, "") + "." : "";
  return prefix + ({ "--num": "value", "--head": "header" }[name] ?? name.slice(2));
}
const px = (v) => Math.round(parseFloat(v) || 0);
const k = (n) => (n === 0 ? "" : n > 0 ? ` + ${n}` : ` − ${-n}`);
const fmt = (m) => (Math.abs(m - 1) < 1e-6 ? "" : `${+m.toFixed(3)} × `);

function constraintsFor(el) {
  const me = el.dataset.ix;
  const cs = getComputedStyle(el);
  const a = (n) => el.getAttribute(S + n);
  const has = (n) => el.hasAttribute(S + n);
  const to = (v) => labelOf(el, v || a("to"));
  const mbs = px(cs.marginBlockStart), mbe = px(cs.marginBlockEnd);
  const mis = px(cs.marginInlineStart), mie = px(cs.marginInlineEnd);
  const out = [];
  const side = a("side");
  if (side === "below") out.push(`${me}.top = ${to()}.bottom${k(mbs)}`);
  if (side === "above") out.push(`${me}.bottom = ${to()}.top${k(-mbe)}`);
  if (side === "after") out.push(`${me}.leading = ${to()}.trailing${k(mis)}`);
  if (side === "before") out.push(`${me}.trailing = ${to()}.leading${k(-mie)}`);
  if (has("after")) out.push(`${me}.leading ${has("align-trailing") ? "≥" : "="} ${to(a("after"))}.trailing${k(mis + px(cs.paddingInlineStart))}`);
  if (has("align-top")) out.push(`${me}.top = ${to(a("align-top"))}.top${k(mbs)}`);
  if (has("align-bottom")) out.push(`${me}.bottom = ${to(a("align-bottom"))}.bottom${k(-mbe)}`);
  if (has("align-leading")) out.push(`${me}.leading = ${to(a("align-leading"))}.leading${k(mis)}`);
  if (has("align-trailing")) out.push(`${me}.trailing = ${to(a("align-trailing"))}.trailing${k(-mie)}`);
  if (has("pin-top")) out.push(`${me}.top = superview.top`);
  if (has("pin-x")) out.push(`${me}.leading = superview.leading`, `${me}.trailing = superview.trailing`);
  if (a("align-x") === "center") out.push(`${me}.centerX = ${to()}.centerX`);
  if (a("align-y") === "center") out.push(`${me}.centerY = ${to()}.centerY`);
  if (has("sync-width")) out.push(`${me}.width = ${fmt(parseFloat(cs.getPropertyValue("--⚓️-mult-x")) || 1)}${to(a("sync-width"))}.width${k(px(cs.getPropertyValue("--⚓️-offset-x")))}`);
  if (has("sync-height")) out.push(`${me}.height = ${to(a("sync-height"))}.height`);
  const p = el.dataset.ixPriority;
  return p ? out.map((l) => `${l}  @${p}`) : out;
}

function guideLines(el) {
  const cs = getComputedStyle(el);
  const me = el.dataset.ix;
  if (me === "safeAreaLayoutGuide")
    return [`insets = (top ${px(cs.marginTop)}, leading ${px(cs.marginInlineStart)}, bottom ${px(cs.marginBottom)}, trailing ${px(cs.marginInlineEnd)})`];
  const margin = px(getComputedStyle(app).getPropertyValue("--margin"));
  if (me === "layoutMarginsGuide")
    return [`${me}.leading = safeAreaLayoutGuide.leading + ${margin}`, `${me}.trailing = safeAreaLayoutGuide.trailing − ${margin}`];
  if (me === "readableContentGuide")
    return [`${me}.width ≤ 672   (now ${el.clientWidth})`, `${me}.centerX = layoutMarginsGuide.centerX`, `${me}.leading ≥ layoutMarginsGuide.leading`];
  if (me === "rings") return [`rings.width = rings.height   (aspectRatio 1:1)`];
  if (me === "largeTitle") return [`largeTitle.leading = readableContentGuide.leading   (in flow)`];
  return [];
}

const KEYS = ["safeAreaLayoutGuide", "layoutMarginsGuide", "readableContentGuide", "largeTitle", "avatar", "inlineTitle",
  "activityCard", "rings", "stepsCard", "steps.title", "steps.time", "steps.trend", "heartCard", "sleepCard",
  "distanceCard", "distance.title", "distance.time", "distance.trend", "mindfulCard", "waterCard", "toolbar"];

function renderInspector() {
  list.replaceChildren(
    ...KEYS.map((key) => {
      const el = $(`[data-ix="${key}"]`);
      const lines = [...guideLines(el), ...constraintsFor(el)];
      const notes = (el.dataset.ixExtra ?? "").split(";").filter(Boolean);
      const li = document.createElement("li");
      const b = document.createElement("button");
      b.className = "ix-row";
      b.dataset.key = key;
      b.innerHTML = `<span class="ix-name">${key}</span>` +
        lines.map((l) => `<code>${l}</code>`).join("") +
        notes.map((n) => `<code class="note">${n.trim()}</code>`).join("");
      li.append(b);
      return li;
    }),
  );
}

let lit = [];
function clearHighlight() {
  lit.forEach((el) => el.classList.remove("ix-hl"));
  lit = [];
}
function highlight(key, scroll) {
  clearHighlight();
  const el = $(`[data-ix="${key}"]`);
  const band = { layoutMarginsGuide: ".xr-margins", readableContentGuide: ".xr-readable" }[key];
  lit = [band ? $(band) : el];
  lit.forEach((n) => n.classList.add("ix-hl"));
  if (scroll && !band && el.closest(".scroller")) el.scrollIntoView({ block: "nearest", behavior: reduce.matches ? "auto" : "smooth" });
}
list.addEventListener("pointerover", (e) => { const r = e.target.closest(".ix-row"); if (r) highlight(r.dataset.key); });
list.addEventListener("pointerleave", clearHighlight);
list.addEventListener("focusin", (e) => { const r = e.target.closest(".ix-row"); if (r) highlight(r.dataset.key, true); });
list.addEventListener("focusout", clearHighlight);
list.addEventListener("click", (e) => { const r = e.target.closest(".ix-row"); if (r) highlight(r.dataset.key, true); });

// initial trait collection before first paint (no glide on load)
setDevice("fill");
requestAnimationFrame(() => requestAnimationFrame(() => app.removeAttribute("data-booting")));
