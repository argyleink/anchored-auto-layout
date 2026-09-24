// State only: the button flips one attribute, dir, on <html>. Nothing is
// repositioned by script; the anchored sides are logical so they mirror.
// A view transition animates the swap where supported (skipped for
// reduced motion — then it's an instant mirror).
// It's set on the root element rather than the .app wrapper on purpose: the
// menu is a [popover], so its containing block is the viewport, and anchor()'s
// start/end keywords resolve against the containing block's direction.
const root = document.documentElement;
const flip = document.querySelector(".flip");
const value = document.querySelector(".flip-value");
const reduce = matchMedia("(prefers-reduced-motion: reduce)");

function mirror() {
  const next = root.dir === "rtl" ? "ltr" : "rtl";
  root.dir = next;
  value.textContent = next;
  flip.setAttribute("aria-pressed", String(next === "rtl"));
}

flip.addEventListener("click", () => {
  if (document.startViewTransition && !reduce.matches) document.startViewTransition(mirror);
  else mirror();
});

document.querySelector(".composer").addEventListener("submit", (e) => e.preventDefault());

// Show the menu open so its trailing alignment is visible from the start.
document.getElementById("menu").showPopover();
