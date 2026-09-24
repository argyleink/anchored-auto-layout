// State only. Two jobs, no position maths anywhere:
// 1. Trait changes: like traitCollectionDidChange, deactivate one constraint
//    set and activate the other. Each view lists its size-class-specific
//    constraints in data-compact / data-regular ("below align-x=center"), and
//    activating a set is just adding/removing those data-⚓️-* attributes.
// 2. The inspector: point the highlight's data-⚓️-fill at the hovered view.
const page = document.querySelector(".page");
const app = document.querySelector(".app");
const hl = app.querySelector(".hl");
const trait = page.querySelector(".trait");
const framed = matchMedia("(min-width: 720px) and (min-height: 560px)");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const A = "data-⚓️-";

const parse = (s = "") =>
  s.split(/\s+/).filter(Boolean).map((t) => [t.split("=")[0], t.split("=")[1] ?? ""]);

function setDevice(device) {
  page.dataset.device = device;
  // desktop always shows a device frame; a phone is the device itself, and
  // only previews Landscape / iPad as a zoomed-down frame
  page.classList.toggle("framed", framed.matches || device !== "portrait");
  page.classList.toggle("zoomed", !framed.matches && device !== "portrait");
}

function sizeClass() {
  if (page.classList.contains("zoomed")) return "regular"; // logical width ≥ 820
  return app.clientWidth >= 600 ? "regular" : "compact"; // UIKit's regular-width threshold
}

function activate(sc) {
  if (app.dataset.sizeClass === sc) return;
  const off = sc === "regular" ? "compact" : "regular";
  for (const view of app.querySelectorAll("[data-compact]")) {
    for (const [k] of parse(view.dataset[off])) view.removeAttribute(A + k);
    for (const [k, v] of parse(view.dataset[sc])) view.setAttribute(A + k, v);
  }
  app.dataset.sizeClass = page.dataset.sc = trait.value = sc;
  page.querySelector(".sc-label").textContent = sc;
}

const withTransition = (fn) =>
  document.startViewTransition && !reduced.matches ? document.startViewTransition(fn) : fn();

page.querySelector(".seg").addEventListener("change", (e) => {
  withTransition(() => {
    setDevice(e.target.value);
    activate(sizeClass());
  });
});

// initial device: iPad (regular) on desktop, the phone itself on phones
if (framed.matches) page.querySelector('[value="ipad"]').checked = true;
setDevice(page.querySelector('[name="device"]:checked').value);
framed.addEventListener("change", () => setDevice(page.dataset.device));
new ResizeObserver(() => activate(sizeClass())).observe(app);
activate(sizeClass());

// ---------- inspector ----------
const inspect = page.querySelector('[name="inspect"]');
inspect.addEventListener("change", () => page.classList.toggle("inspecting", inspect.checked));
if (framed.matches && innerWidth >= 1200) inspect.click();

function focusView(section) {
  page.querySelectorAll(".c-list .active").forEach((s) => s.classList.remove("active"));
  if (!section) return hl.classList.remove("on");
  section.classList.add("active");
  const name = section.dataset.target;
  const view = app.querySelector(`[data-⚓️-name="${name}"]`);
  hl.setAttribute(A + "fill", name);
  hl.dataset.label = view.dataset.label;
  hl.classList.add("on");
  return view;
}

const list = page.querySelector(".c-list");
list.addEventListener("pointerover", (e) => focusView(e.target.closest("section")));
list.addEventListener("focusin", (e) => {
  focusView(e.target.closest("section"))?.scrollIntoView({ block: "nearest", behavior: reduced.matches ? "auto" : "smooth" });
});
list.addEventListener("pointerleave", () => focusView(null));

// hovering a view in the screen finds its constraints
app.querySelector(".scroll").addEventListener("pointerover", (e) => {
  if (!page.classList.contains("inspecting")) return;
  const view = e.target.closest("[data-⚓️-name]");
  const name = view?.getAttribute(A + "name").replace(/--(stat|div)\d/, (m, k) => `--${k}${k === "stat" ? 2 : 1}`).replace(/--p\d+/, "--p5");
  const section = name && list.querySelector(`[data-target="${name}"]`);
  if (!section) return focusView(null);
  focusView(section);
  hl.setAttribute(A + "fill", view.getAttribute(A + "name"));
  hl.dataset.label = view.dataset.label;
  section.scrollIntoView({ block: "nearest" });
});

// a real interaction: follow toggles, the button keeps its equal-width constraint
const follow = app.querySelector(".btn-follow");
const followers = app.querySelector(".followers");
follow.addEventListener("click", () => {
  const on = follow.getAttribute("aria-pressed") !== "true";
  follow.setAttribute("aria-pressed", on);
  follow.textContent = on ? "Following" : "Follow";
  followers.textContent = on ? "12.5K" : "12.4K";
});
