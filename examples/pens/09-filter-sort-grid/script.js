// State only: which cells are hidden and each cell's CSS `order`. The grid
// reflows instantly; the anchored tiles glide after their cells on their own.
const grid = document.getElementById("grid");
const cells = [...grid.querySelectorAll(".cell")];
const byOrder = () => [...cells].sort((a, b) => a.style.order - b.style.order);

function applyOrder(list) {
  list.forEach((c, i) => {
    c.style.order = i;
    c.firstElementChild.dataset.rank = i + 1; // shown in X-ray mode
  });
}

const d = (c) => c.dataset;
const hue = (c) => (+d(c).c < 0.03 ? 1000 + +d(c).l : +d(c).h); // neutrals last
const SORTS = {
  hue: (a, b) => hue(a) - hue(b),
  light: (a, b) => d(b).l - d(a).l,
  name: (a, b) => a.textContent.trim().localeCompare(b.textContent.trim()),
};

function sort(kind) {
  applyOrder(kind === "shuffle"
    ? byOrder().map((c) => [Math.random(), c]).sort((x, y) => x[0] - y[0]).map((x) => x[1])
    : [...cells].sort(SORTS[kind]));
}

function filter(family) {
  for (const c of cells) c.hidden = !(family === "all" || d(c).family === family);
}

function move(cell, toIndex) {
  const list = byOrder().filter((c) => c !== cell);
  list.splice(toIndex, 0, cell);
  applyOrder(list);
  document.querySelectorAll('input[name="sort"]').forEach((r) => (r.checked = false)); // now "custom"
}

// Drag reorder: the dragged tile never follows the pointer itself. We only
// find which cell is under the pointer and move the dragged cell there; the
// tile glides to its (new) cell like every other tile.
let dragging = null;
grid.addEventListener("pointerdown", (e) => {
  const tile = e.target.closest(".tile");
  if (!tile || (e.pointerType !== "mouse" && !e.target.closest(".grip"))) return;
  e.preventDefault();
  dragging = tile.parentElement;
  tile.setPointerCapture(e.pointerId);
  tile.classList.add("lifted");
  tile.focus({ preventScroll: true });
});
grid.addEventListener("pointermove", (e) => {
  if (!dragging) return;
  const over = document.elementsFromPoint(e.clientX, e.clientY)
    .find((el) => el.classList.contains("cell") && el !== dragging && !el.hidden);
  if (over) move(dragging, byOrder().indexOf(over));
});
const drop = () => {
  dragging?.querySelector(".tile").classList.remove("lifted");
  dragging = null;
};
grid.addEventListener("pointerup", drop);
grid.addEventListener("pointercancel", drop);

// Keyboard reorder: Alt + arrow moves the focused swatch one visible slot.
grid.addEventListener("keydown", (e) => {
  const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
  if (!e.altKey || !step || !e.target.matches(".tile")) return;
  e.preventDefault();
  const visible = byOrder().filter((c) => !c.hidden);
  const cell = e.target.parentElement;
  const neighbour = visible[visible.indexOf(cell) + step];
  if (neighbour) move(cell, byOrder().indexOf(neighbour));
});

document.querySelectorAll('input[name="filter"]').forEach((r) => (r.onchange = () => filter(r.value)));
document.querySelectorAll('input[name="sort"]').forEach((r) => (r.onchange = () => sort(r.value)));
document.getElementById("shuffle").onclick = () => {
  document.querySelectorAll('input[name="sort"]').forEach((r) => (r.checked = false));
  sort("shuffle");
};
document.getElementById("xray").onchange = (e) => document.body.classList.toggle("xray", e.target.checked);

applyOrder(cells);
