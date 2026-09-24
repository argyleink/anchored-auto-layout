// Pointer logic + state only. While dragging, the bubble follows the pointer
// with a translate offset. On release we pick the nearest side of the feed
// (compare the pointer with the feed's rect), write it to data-⚓️-side, and
// drop the offset: the library moves and tweens the lane, the offset eases to 0.
const stage = document.querySelector(".stage");
const feed = document.querySelector(".feed");
const lane = document.querySelector(".lane");
const pip = document.querySelector(".pip");
const zones = [...document.querySelectorAll(".zone")];
const status = document.getElementById("status");
const SIDE = "data-⚓️-side";

const rtl = () => getComputedStyle(stage).direction === "rtl";

// Physical direction -> logical side (before/after swap in RTL).
function logical(dir) {
  if (dir === "left") return rtl() ? "after" : "before";
  if (dir === "right") return rtl() ? "before" : "after";
  return dir === "up" ? "above" : "below";
}

function nearestSide(x, y) {
  const r = feed.getBoundingClientRect();
  const u = (x - (r.left + r.width / 2)) / r.width;
  const v = (y - (r.top + r.height / 2)) / r.height;
  if (Math.abs(u) > Math.abs(v)) return logical(u < 0 ? "left" : "right");
  return logical(v < 0 ? "up" : "down");
}

function dock(side) {
  lane.setAttribute(SIDE, side);
  const horizontal = side === "above" || side === "below";
  lane.toggleAttribute("data-⚓️-align-leading", horizontal);
  lane.toggleAttribute("data-⚓️-align-top", !horizontal);
  status.innerHTML = `Docked <b>${side}</b>`;
}

let start = null;

pip.addEventListener("pointerdown", (e) => {
  if (e.button !== 0) return;
  pip.setPointerCapture(e.pointerId);
  start = { x: e.clientX, y: e.clientY };
  pip.classList.add("held");
  stage.classList.add("dragging");
});

pip.addEventListener("pointermove", (e) => {
  if (!start) return;
  pip.style.translate = `${e.clientX - start.x}px ${e.clientY - start.y}px`;
  const side = nearestSide(e.clientX, e.clientY);
  zones.forEach((z) => z.classList.toggle("hot", z.dataset.zone === side));
});

function release(e) {
  if (!start) return;
  const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y) > 4;
  start = null;
  if (moved) dock(nearestSide(e.clientX, e.clientY));
  pip.classList.remove("held");
  stage.classList.remove("dragging");
  zones.forEach((z) => z.classList.remove("hot"));
  pip.style.translate = "";
}
pip.addEventListener("pointerup", release);
pip.addEventListener("pointercancel", release);

const KEYS = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };
pip.addEventListener("keydown", (e) => {
  if (!KEYS[e.key]) return;
  e.preventDefault();
  dock(logical(KEYS[e.key]));
});
