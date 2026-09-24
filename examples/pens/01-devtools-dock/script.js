// State only: the dock side is one attribute value. The cross-axis edge the
// panel lines up with (top when beside the page, leading when below it) is
// the other attribute that changes. No measuring, no position maths.
const panel = document.querySelector(".devtools");
const SIDE = "data-⚓️-side";

document.querySelector(".seg").addEventListener("change", (e) => {
  const side = e.target.value;
  panel.setAttribute(SIDE, side);
  panel.toggleAttribute("data-⚓️-align-leading", side === "below");
  panel.toggleAttribute("data-⚓️-align-top", side !== "below");
});
