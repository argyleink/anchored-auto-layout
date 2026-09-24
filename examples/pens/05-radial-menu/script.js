// State only: open/closed, and which item holds which side. Positions come
// from data-⚓️-side (+ align-x/align-y to centre on the cross axis).
const hub = document.getElementById("hub");
const items = [...document.querySelectorAll(".item")];
const status = document.getElementById("status");
const SIDES = ["above", "after", "below", "before"]; // clockwise (LTR)
const side = (el) => el.getAttribute("data-⚓️-side");

// most-recently-used first: index 0 sits above, then clockwise
let order = SIDES.map((s) => items.find((el) => side(el) === s));

function applyOrder() {
  order.forEach((el, i) => {
    const s = SIDES[i];
    el.setAttribute("data-⚓️-side", s);
    const vertical = s === "above" || s === "below";
    // centre on the cross axis
    el.setAttribute(`data-⚓️-align-${vertical ? "x" : "y"}`, "center");
    el.removeAttribute(`data-⚓️-align-${vertical ? "y" : "x"}`);
  });
}

function setOpen(open, { focus = true } = {}) {
  hub.setAttribute("aria-expanded", String(open));
  for (const el of items) el.hidden = !open;
  if (open && focus) order[0].querySelector("button").focus();
  if (!open && focus) hub.focus();
}
const isOpen = () => hub.getAttribute("aria-expanded") === "true";

hub.addEventListener("click", () => setOpen(!isOpen(), { focus: false }));

for (const el of items) {
  el.querySelector("button").addEventListener("click", (e) => {
    const btn = e.currentTarget;
    status.textContent = `${btn.dataset.action}.`;
    if (order[0] === el) return;
    order = [el, ...order.filter((x) => x !== el)];
    // Changing sides across axes (above -> after) swaps which inset is set,
    // which CSS can't interpolate, so a view transition animates the snap.
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || reduce) return applyOrder();
    document.documentElement.classList.add("reordering");
    const vt = document.startViewTransition(applyOrder);
    vt.finished.finally(() => {
      document.documentElement.classList.remove("reordering");
      btn.focus();
    });
  });
}

// Arrow keys move in the direction of the side (mirrored in RTL).
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && isOpen()) return setOpen(false);
  if (!isOpen()) return;
  const rtl = getComputedStyle(hub).direction === "rtl";
  const map = { ArrowUp: "above", ArrowDown: "below", ArrowLeft: rtl ? "after" : "before", ArrowRight: rtl ? "before" : "after" };
  const want = map[e.key];
  if (!want) return;
  e.preventDefault();
  items.find((el) => side(el) === want)?.querySelector("button").focus();
});
