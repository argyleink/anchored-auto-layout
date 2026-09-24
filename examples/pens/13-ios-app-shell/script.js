// State only. Each view's constraints are data-⚓️-* attributes; this file swaps which set
// is active (size class, push, extend-under-bars, sheet detent) exactly like
// NSLayoutConstraint.deactivate(old) / .activate(new). No measuring, no position maths.
const P = "data-⚓️-";
const win = document.querySelector(".window");
const app = document.querySelector(".app");
const el = Object.fromEntries([...document.querySelectorAll("[data-key]")].map((n) => [n.dataset.key, n]));
const sheet = el.sheet;
const inspector = document.getElementById("inspector");
const hlBox = document.querySelector(".hl-box");
const hlLabel = document.querySelector(".hl-label");

const state = { size: "compact", pushed: false, extend: false, detent: "medium", forceCompact: false };
const wide = matchMedia("(min-width: 768px)");

// ---- constraint sets: attributes to activate + the Auto Layout they express ----
// Keys are attribute suffixes (P + key); "" = boolean form.
function constraints(s) {
  const R = s.size === "regular";
  const c = {};
  const set = (key, name, attrs, lines) => (c[key] = { name, attrs, lines });

  set("screen", "view (superview bounds)", { "pin-all": "" }, ["view.edges = window.edges"]);
  set("safe", "view.safeAreaLayoutGuide", { "pin-all": "" }, [
    "safeArea.top = view.top + safeAreaInsets.top",
    "safeArea.bottom = view.bottom − safeAreaInsets.bottom",
    "safeArea.leading/trailing = view ± insets",
  ]);
  set("primary", R ? "split.primaryColumn" : "primaryColumn (= view)",
    R ? { to: "--screen", "sync-width": "", "pin-y": "", "pin-leading": "" } : { "pin-all": "" },
    R ? ["primary.leading = view.leading", "primary.top/bottom = view.top/bottom",
         "primary.width = 0.34 × view.width  @750", "primary.width ≥ 300  @1000", "primary.width ≤ 380  @1000"]
      : ["primary.edges = view.edges"]);
  set("secondary", R ? "split.secondaryColumn" : "secondaryColumn (unused)",
    R ? { after: "--primary", "pin-trailing": "", "pin-y": "" } : { "pin-all": "" },
    R ? ["secondary.leading = primary.trailing", "secondary.trailing = view.trailing", "secondary.top/bottom = view.top/bottom"]
      : ["secondary.edges = view.edges"]);

  set("nav", "navigationBar", { to: "--safe", "align-top": "", "stretch-x": "--primary" }, [
    "navBar.top = safeArea.top",
    "navBar.leading = primary.leading",
    "navBar.trailing = primary.trailing",
    "navBar.height = 44",
  ]);
  set("navTitle", "navigationItem.titleView", { to: "--nav", "center-all": "" }, [
    "title.centerX = navBar.centerX",
    "title.centerY = navBar.centerY",
    "title.width ≤ navBar.width − 200  // clears the bar buttons",
  ]);
  set("navAction", "rightBarButtonItem", { to: "--nav", "align-trailing": "", "align-y": "center" }, [
    "addButton.trailing = navBar.trailing − 8",
    "addButton.centerY = navBar.centerY",
    "addButton.width ≥ 44, height ≥ 44",
  ]);
  set("barTop", "navBar background", { "pin-top": "", "stretch-x": "--primary", "align-bottom": "--nav" }, [
    "navBarBG.top = view.top            // under the status bar",
    "navBarBG.bottom = navBar.bottom",
    "navBarBG.leading/trailing = primary",
  ]);

  set("tabbar", R ? "tabBar (floating, iPadOS)" : "tabBar",
    R ? { to: "--secondary", "align-x": "center", "align-top": "--safe" }
      : { to: "--safe", "align-bottom": "", "stretch-x": "--screen" },
    R ? ["tabBar.centerX = secondary.centerX", "tabBar.top = safeArea.top", "tabBar.height = 44", "tabs: hugging (intrinsic width)"]
      : ["tabBar.bottom = safeArea.bottom", "tabBar.leading/trailing = view", "tabBar.height = 49", "tabs: distribution = .fillEqually"]);
  set("barBottom", "tabBar background", { "align-top": "--tabbar", "pin-bottom": "", "stretch-x": "--screen" },
    R ? ["(hidden in regular width)"]
      : ["tabBarBG.top = tabBar.top", "tabBarBG.bottom = view.bottom   // under the home indicator", "tabBarBG.leading/trailing = view"]);

  const top = s.extend ? { "pin-top": "" } : { below: "--nav" };
  const bottom = s.extend ? { "pin-bottom": "" } : R ? { "align-bottom": "--primary" } : { above: "--tabbar" };
  set("content", "scrollView", { ...top, ...bottom, "stretch-x": "--primary" }, [
    s.extend ? "scrollView.top = view.top   // extendedLayoutIncludesOpaqueBars" : "scrollView.top = navBar.bottom",
    s.extend ? "scrollView.bottom = view.bottom" : R ? "scrollView.bottom = primary.bottom" : "scrollView.bottom = tabBar.top",
    "scrollView.leading/trailing = primary",
    "cells.leading/trailing = layoutMargins (16)",
  ]);

  set("detail", R ? "secondary viewController" : "pushed viewController",
    R ? { fill: "--secondary" }
      : { to: "--screen", [s.pushed ? "align-leading" : "side"]: s.pushed ? "" : "after", "sync-width": "", "pin-top": "", above: "--tabbar" },
    R ? ["detail.edges = secondary.edges"]
      : [s.pushed ? "detail.leading = view.leading        // pushed" : "detail.leading = view.trailing       // side=after, off-screen",
         "detail.width = view.width",
         "detail.top = view.top",
         "detail.bottom = tabBar.top"]);
  set("dSafe", "detail.safeAreaLayoutGuide", { "pin-all": "" }, ["dSafe.top = detail.top + safeAreaInsets.top", "dSafe.bottom = detail.bottom"]);
  set("dNav", "detail navigationBar", { to: "--d-safe", "align-top": "", "pin-x": "" }, ["dNav.top = dSafe.top", "dNav.leading/trailing = detail", "dNav.height = 44"]);
  set("dBack", "backBarButtonItem", { to: "--d-nav", "align-leading": "", "align-y": "center" },
    R ? ["(hidden: split view shows both columns)"] : ["back.leading = dNav.leading + 4", "back.centerY = dNav.centerY"]);
  set("dTitle", "detail title", { to: "--d-nav", "center-all": "" }, ["dTitle.center = dNav.center", "dTitle.width ≤ dNav.width − 200", "alpha follows albumTitle scroll-out"]);
  set("dMore", "detail rightBarButtonItem", { to: "--d-nav", "align-trailing": "", "align-y": "center" }, ["more.trailing = dNav.trailing − 8", "more.centerY = dNav.centerY"]);
  set("dBar", "detail navBar background", { "pin-top": "", "pin-x": "", "align-bottom": "--d-nav" }, ["dNavBG.top = detail.top", "dNavBG.bottom = dNav.bottom"]);
  set("dContent", "detail scrollView", { below: "--d-nav", "pin-x": "", "pin-bottom": "" }, ["dScroll.top = dNav.bottom", "dScroll.bottom = detail.bottom", "dScroll.leading/trailing = detail"]);

  set("fab", "inspector button",
    R ? { to: "--safe", "align-bottom": "", "align-trailing": "" } : { to: "--tabbar", above: "", "align-trailing": "--safe" },
    R ? ["fab.bottom = safeArea.bottom − 20", "fab.trailing = safeArea.trailing − 20"]
      : ["fab.bottom = tabBar.top − 12", "fab.trailing = safeArea.trailing − 16"]);

  set("statusBar", "status bar (simulated)", { "pin-top": "", "pin-x": "", above: "--safe" }, ["statusBar.top = view.top", "statusBar.bottom = safeArea.top"]);
  set("island", "Dynamic Island (simulated)", { to: "--screen", "align-top": "", "align-x": "center" }, ["island.top = view.top + 11", "island.centerX = view.centerX"]);
  set("home", "home indicator (simulated)", { to: "--screen", "align-bottom": "", "align-x": "center" }, ["home.bottom = view.bottom − 8", "home.centerX = view.centerX"]);

  set("sheet", R ? "formSheet" : `sheet (.${s.detent} detent)`,
    R ? { to: "--window", "center-all": "" } : { to: "--window", "align-bottom": "", "stretch-x": "", "sync-height": "" },
    R ? ["sheet.center = window.center", "sheet.width = 540  @750, ≤ 0.9 × window.width", "sheet.height = 620  @750, ≤ 0.85 × window.height"]
      : ["sheet.bottom = window.bottom", "sheet.leading/trailing = window",
         s.detent === "large" ? "sheet.height = 1.0 × window.height − (safeTop + 10)" : "sheet.height = 0.5 × window.height"]);
  set("sSafe", "sheet.safeAreaLayoutGuide", { "pin-all": "" }, ["sSafe.bottom = sheet.bottom − safeAreaInsets.bottom"]);
  set("grabber", "grabber", { "pin-top": "", "pin-x": "", "align-self": "center" }, ["grabber.top = sheet.top + 5", "grabber.centerX = sheet.centerX", "grabber.size = 36 × 5"]);
  set("sDone", "Done button", { to: "--s-safe", "align-bottom": "", "stretch-x": "" }, ["done.bottom = sSafe.bottom − 16", "done.leading/trailing = sSafe ± 20", "done.height = 50"]);
  return c;
}

// Layout attributes the swap owns (everything except identity/behaviour attributes).
const KEEP = new Set(["name", "transition", "root", "scope", "scope-name", "try", "morph-from"]);
function activate(node, attrs) {
  for (const a of [...node.attributes]) {
    if (a.name.startsWith(P) && !KEEP.has(a.name.slice(P.length))) node.removeAttribute(a.name);
  }
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(P + k, v);
}

let current = constraints(state);
function apply() {
  state.size = wide.matches && !state.forceCompact ? "regular" : "compact";
  win.dataset.size = state.size;
  current = constraints(state);
  for (const [key, c] of Object.entries(current)) if (el[key]) activate(el[key], c.attrs);
  const R = state.size === "regular";
  app.toggleAttribute("data-pushed", !R && state.pushed);
  app.toggleAttribute("data-extend", state.extend);
  el.detail.inert = !R && !state.pushed;
  sheet.dataset.detent = state.detent;
  if (R && !document.querySelector(".album-row[aria-current]")) showAlbum(document.querySelector(".album-row"));
  if (!R && !state.pushed) document.querySelector(".album-row[aria-current]")?.removeAttribute("aria-current");
  renderInspector();
}

// ---- album detail content (state, not layout) ----
function showAlbum(row) {
  document.querySelectorAll(".album-row[aria-current]").forEach((r) => r.removeAttribute("aria-current"));
  row.setAttribute("aria-current", "true");
  const d = row.dataset;
  el.detail.style.setProperty("--album-hue", d.hue);
  el.detail.querySelector(".album-title").textContent = d.title;
  el.detail.querySelector(".album-artist").textContent = d.artist;
  el.detail.querySelector(".album-meta").textContent = `Alternative · ${d.year} · Lossless`;
  el.dTitle.textContent = d.title;
  const tracks = d.tracks.split("|");
  el.detail.querySelector(".tracks").replaceChildren(...tracks.map((t) => Object.assign(document.createElement("li"), { textContent: t })));
  el.detail.querySelector(".tracks-foot").textContent = `${tracks.length} songs, ${tracks.length * 4} minutes`;
  el.dContent.scrollTop = 0;
}

document.querySelector(".albums").addEventListener("click", (e) => {
  const row = e.target.closest(".album-row");
  if (!row) return;
  showAlbum(row);
  if (state.size === "compact") { state.pushed = true; apply(); el.dBack.focus({ preventScroll: true }); }
});
function pop() {
  if (!state.pushed) return;
  const row = document.querySelector(".album-row[aria-current]");
  state.pushed = false;
  apply();
  row?.focus({ preventScroll: true });
}
el.dBack.addEventListener("click", pop);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && state.pushed && !sheet.matches(":popover-open")) pop();
});
// interactive-pop stand-in: a swipe from the leading edge pops (threshold only, no tracking)
let edge = null;
el.detail.addEventListener("pointerdown", (e) => {
  const r = el.detail.getBoundingClientRect();
  edge = state.pushed && e.clientX - r.left < 24 ? e.clientX : null;
});
el.detail.addEventListener("pointerup", (e) => { if (edge !== null && e.clientX - edge > 60) pop(); edge = null; });

// ---- tabs ----
el.tabbar.addEventListener("click", (e) => {
  const tab = e.target.closest(".tab");
  if (!tab) return;
  el.tabbar.querySelectorAll(".tab").forEach((t) => t.setAttribute("aria-pressed", String(t === tab)));
  document.querySelectorAll(".panel").forEach((p) => (p.hidden = p.dataset.panel !== tab.dataset.tab));
  el.navTitle.textContent = tab.querySelector("span").textContent;
  el.content.scrollTop = 0;
  state.pushed = false;
  apply();
});

// ---- options ----
document.getElementById("opt-sim").addEventListener("change", (e) => win.toggleAttribute("data-sim", e.target.checked));
document.getElementById("opt-extend").addEventListener("change", (e) => { state.extend = e.target.checked; apply(); });
document.getElementById("opt-compact").addEventListener("change", (e) => { state.forceCompact = e.target.checked; apply(); });
wide.addEventListener("change", apply);

// ---- sheet: presentation + detents ----
function present(title) {
  sheet.querySelector("#sheet-title").textContent = title;
  state.detent = "medium";
  apply();
  sheet.showPopover();
}
el.navAction.addEventListener("click", () => present("Playlists"));
el.dMore.addEventListener("click", () => present("Add to a Playlist"));
function setDetent(d) { state.detent = d; apply(); }
el.grabber.addEventListener("click", () => setDetent(state.detent === "medium" ? "large" : "medium"));
// drag on the grabber/header: direction picks the next detent (no drag tracking maths)
let dragY = null;
for (const handle of [el.grabber, sheet.querySelector(".s-head")]) {
  handle.addEventListener("pointerdown", (e) => { dragY = e.clientY; });
}
sheet.addEventListener("pointerup", (e) => {
  if (dragY === null) return;
  const dy = e.clientY - dragY;
  dragY = null;
  if (dy < -30) setDetent("large");
  else if (dy > 30) state.detent === "large" ? setDetent("medium") : sheet.hidePopover();
});
sheet.addEventListener("toggle", (e) => { if (e.newState === "open") renderInspector(); });

// ---- constraints inspector (X-ray) ----
const LABEL = { "pin-all": "pin-all", "center-all": "center-all" };
function renderInspector() {
  if (!inspector.matches(":popover-open")) return;
  inspector.querySelector(".trait").textContent =
    `horizontalSizeClass = .${state.size}${state.pushed && state.size === "compact" ? " · pushed" : ""}`;
  const groups = state.size === "regular"
    ? ["primary", "secondary", "nav", "content", "tabbar", "detail", "dNav", "dContent", "fab", "sheet", "safe"]
    : ["safe", "nav", "navTitle", "navAction", "barTop", "content", "tabbar", "barBottom", "detail", "dNav", "dBack", "dContent", "fab", "sheet", "grabber", "sDone", "statusBar", "island", "home"];
  const list = inspector.querySelector(".i-list");
  const activeKey = list.querySelector("[aria-current]")?.dataset.for;
  list.replaceChildren(...groups.map((key) => {
    const c = current[key];
    const b = document.createElement("button");
    b.className = "i-item";
    b.dataset.for = key;
    if (key === activeKey) b.setAttribute("aria-current", "true");
    const attrs = Object.entries(c.attrs).map(([k, v]) => (v === "" ? k : `${k}="${v}"`)).join(" ");
    b.innerHTML = `<b></b><span></span><span class="attrs"></span>`;
    b.children[0].textContent = c.name;
    b.children[1].textContent = c.lines.join("\n");
    b.children[2].textContent = attrs;
    return b;
  }));
  if (activeKey) highlight(activeKey);
}

// A named anchor per highlighted view, so the box/label can constrain to it too.
function anchorFor(key) {
  const n = el[key];
  if (n.hasAttribute(P + "name")) return n.getAttribute(P + "name");
  n.setAttribute(P + "name", `--hl-${key}`); // borrow an anchor name for the X-ray only
  return `--hl-${key}`;
}
function highlight(key) {
  if (!key || !el[key]) { hlBox.hidePopover?.(); hlLabel.hidePopover?.(); return; }
  const name = anchorFor(key);
  hlBox.setAttribute(P + "fill", name);
  hlLabel.setAttribute(P + "to", name);
  const side = el[key].getAttribute(P + "side");
  hlLabel.textContent = `${current[key].name}${side ? ` · side=${side}` : ""}`;
  if (!hlBox.matches(":popover-open")) hlBox.showPopover();
  if (!hlLabel.matches(":popover-open")) hlLabel.showPopover();
}
const list = inspector.querySelector(".i-list");
const onHover = (e) => {
  const item = e.target.closest(".i-item");
  if (!item) return;
  list.querySelectorAll("[aria-current]").forEach((n) => n.removeAttribute("aria-current"));
  item.setAttribute("aria-current", "true");
  highlight(item.dataset.for);
};
list.addEventListener("pointerover", onHover);
list.addEventListener("focusin", onHover);
list.addEventListener("click", onHover);

el.fab.addEventListener("click", () => {
  const open = !inspector.matches(":popover-open");
  inspector.togglePopover(open);
  el.fab.setAttribute("aria-expanded", String(open));
  win.toggleAttribute("data-xray", open);
  if (open) renderInspector();
  else { hlBox.hidePopover(); hlLabel.hidePopover(); }
});

apply();
