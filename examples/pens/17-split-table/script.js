// The only state is --panel-w. Everything else is attributes + container queries.
// Drag: width follows the pointer. Release (or arrow key): snap to the nearest stop.
// Each row is a grid of invisible slots; every visible value is data-⚓️-fill on its slot with glide,
// so when the grid reflows at a new width the values travel to their new column and alignment.
const STOPS = [340, 460, 600, 780];
const view = document.querySelector(".viewport");
const panel = document.querySelector(".panel");
const grip = document.querySelector(".grip");
const readout = document.getElementById("readout");

const DEALS = [
  ["Proposal", [["Tideline", "USD 450", "27 Aug", 2], ["Bramble", "USD 24k", "15 Oct", 1], ["Ashford", "USD 52k", "29 Oct", 1]]],
  ["Demo", [["Fielded", "USD 320", "12 Sept", 2], ["alvi.sh", "USD 10k", "3 Sept", 1], ["Vesper", "USD 18k", "22 Oct", 1]]],
  ["Leads", [["Holloway", "USD 180", "27 Sept", 3], ["Northlane", "USD 36k", "5 Nov", 1], ["Quietwork", "USD 12k", "12 Nov", 0]]],
  ["Closed Won", [["Wovenpath", "USD 125", "10 Aug", 1], ["Halden", "USD 28k", "21 Sept", 1]]],
];

const hue = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
const avatars = (name, n) => n
  ? `<span class="stack">${Array.from({ length: n }, (_, i) => `<i class="avatar" style="--h:${hue(name + i)}"></i>`).join("")}</span>`
  : '<span class="none">–</span>';

// ghost = invisible copy that gives the slot its intrinsic size; node = the real value, anchored to the slot
const slot = (kind, i, html) =>
  `<div class="slot s-${kind}" style="--i:${i}" data-⚓️-name="--v" data-⚓️-scope-name="--v">
     <span class="ghost" aria-hidden="true">${html}</span>
     <div class="node" data-⚓️-to="--v" data-⚓️-fill data-⚓️-transition="glide">${html}</div>
   </div>`;

document.querySelector(".labels").innerHTML =
  slot("name", 0, "<b>Company</b>") + slot("amt", 1, "Value") + slot("owners", 2, "Owners") + slot("date", 3, "Close") + slot("who", 4, "&nbsp;");

document.querySelector(".rows").innerHTML = DEALS.map(([group, rows]) =>
  `<div class="row group"><span>${group}<span class="n">${rows.length}</span></span></div>` +
  rows.map(([name, value, date, owners]) => `
    <div class="row">
      ${slot("name", 0, `<i class="logo" style="--h:${hue(name)}">${name[0]}</i><b>${name}</b>`)}
      ${slot("amt", 1, value)}
      ${slot("owners", 2, avatars(name, owners))}
      ${slot("date", 3, date)}
      ${slot("who", 4, `<i class="avatar" style="--h:${hue(name + "x")}"></i>`)}
    </div>`).join("")
).join("");

// ghost stops: anchored to the stage, same edge as the panel, just different widths
document.querySelector(".stops").innerHTML = STOPS.map((w) =>
  `<div class="stop" data-w="${w}" style="--w:${w}px"
     data-⚓️-to="--stage" data-⚓️-align-leading data-⚓️-stretch-y><span>${w}</span></div>`).join("");
const stopEls = [...document.querySelectorAll(".stop")];

const max = () => Math.max(STOPS[0], view.clientWidth - 40);
const fits = () => STOPS.filter((w) => w <= max());
const nearest = (w) => fits().reduce((a, b) => (Math.abs(b - w) < Math.abs(a - w) ? b : a));

const LAYOUTS = ["compact: value under name", "value column, left", "owners join, values pull right", "roomy: values spread"];
const layoutFor = (w) => (w >= 680 ? 3 : w >= 520 ? 2 : w >= 400 ? 1 : 0);

function set(w) {
  view.style.setProperty("--panel-w", `${w}px`);
  readout.textContent = `${Math.round(w)}px · ${LAYOUTS[layoutFor(w)]}`;
  const n = nearest(w);
  stopEls.forEach((s) => s.classList.toggle("near", +s.dataset.w === n));
}
function snap(w) {
  view.classList.add("snapping");
  set(nearest(w));
}

let dragging = false;
grip.addEventListener("pointerdown", (e) => {
  dragging = true;
  grip.setPointerCapture(e.pointerId);
  view.classList.remove("snapping");
  view.toggleAttribute("data-dragging", true);
});
grip.addEventListener("pointermove", (e) => {
  if (!dragging) return;
  const left = panel.getBoundingClientRect().left;
  set(Math.min(max(), Math.max(STOPS[0] - 40, e.clientX - left)));
});
const end = () => {
  if (!dragging) return;
  dragging = false;
  view.toggleAttribute("data-dragging", false);
  snap(panel.getBoundingClientRect().width);
};
grip.addEventListener("pointerup", end);
grip.addEventListener("pointercancel", end);

grip.addEventListener("keydown", (e) => {
  const list = fits();
  const i = list.indexOf(nearest(panel.getBoundingClientRect().width));
  const next = { ArrowRight: i + 1, ArrowUp: i + 1, ArrowLeft: i - 1, ArrowDown: i - 1, Home: 0, End: list.length - 1 }[e.key];
  if (next === undefined) return;
  e.preventDefault();
  snap(list[Math.min(list.length - 1, Math.max(0, next))]);
});

addEventListener("resize", () => snap(panel.getBoundingClientRect().width));
set(STOPS[0]);
