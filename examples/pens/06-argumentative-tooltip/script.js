// State + pointer logic only. The tooltip's position (and whether the
// browser overrules the requested side) is all CSS: data-⚓️-side +
// data-⚓️-try="flip-all", reported via @container anchored(fallback).
const subject = document.getElementById("subject");
let tip = document.getElementById("tip");
const SIDES = ["above", "after", "below", "before"];
const reduce = matchMedia("(prefers-reduced-motion: reduce)");

tip.showPopover();

// Chrome remembers the last fallback that worked and keeps using it, even
// after the side changes, the fallbacks are removed or the popover is
// re-shown. Only a fresh element re-picks from the requested side, so
// hand the browser a clone whenever the request (or the anchor spot) changes.
function reconsider() {
  const fresh = tip.cloneNode(true);
  tip.replaceWith(fresh);
  tip = fresh;
  tip.showPopover();
}

function ask(side) {
  reconsider();
  tip.setAttribute("data-⚓️-side", side);
  const vertical = side === "above" || side === "below";
  // centre on the cross axis
  tip.setAttribute(`data-⚓️-align-${vertical ? "x" : "y"}`, "center");
  tip.removeAttribute(`data-⚓️-align-${vertical ? "y" : "x"}`);
  if (!reduce.matches) {
    tip.querySelector(".card").animate({ scale: [0.94, 1] }, { duration: 220, easing: "cubic-bezier(.25,1,.5,1)" });
  }
}

// click = ask for the next side; drag = move the anchor around
let drag = null;
let dragged = false;
subject.addEventListener("pointerdown", (e) => {
  const r = subject.getBoundingClientRect(); // where the pointer grabbed the button
  drag = { dx: e.clientX - r.left, dy: e.clientY - r.top, x: e.clientX, y: e.clientY };
  dragged = false;
  subject.setPointerCapture(e.pointerId);
});
subject.addEventListener("pointermove", (e) => {
  if (!drag) return;
  if (!dragged && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return;
  dragged = true;
  subject.dataset.corner = "free";
  subject.style.left = `${e.clientX - drag.dx}px`;
  subject.style.top = `${e.clientY - drag.dy}px`;
});
subject.addEventListener("pointerup", () => {
  drag = null;
  if (dragged) reconsider();
});
subject.addEventListener("click", () => {
  if (dragged) return;
  const next = SIDES[(SIDES.indexOf(tip.getAttribute("data-⚓️-side")) + 1) % SIDES.length];
  ask(next);
});

for (const btn of document.querySelectorAll(".controls [data-corner]")) {
  btn.addEventListener("click", () => {
    subject.style.left = subject.style.top = "";
    subject.dataset.corner = btn.dataset.corner;
    reconsider();
  });
}
