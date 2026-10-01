// The only state is --panel-w. Everything else is attributes + container queries.
// Drag: width follows the pointer. Release (or arrow key): snap to the nearest stop.
const STOPS = [320, 440, 580, 740];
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
const avatars = (name, n) => Array.from({ length: n }, (_, i) => `<i class="avatar" style="--h:${hue(name + i)}"></i>`).join("");

document.querySelector(".rows").innerHTML = DEALS.map(([group, rows]) =>
  `<div class="row group"><span class="c-name">${group} <span class="n">${rows.length}</span></span></div>` +
  rows.map(([name, value, date, owners]) => `
    <div class="row">
      <span class="c-name"><i class="logo" style="--h:${hue(name)}">${name[0]}</i>${name} <span class="inline-value">${value.replace("USD ", "$")}</span></span>
      <span class="c-value">${value}</span>
      <span class="c-owners">${owners ? avatars(name, owners) : '<span class="none">–</span>'}</span>
      <span class="c-date">${date}</span>
      <span class="c-who">${avatars(name + "x", 1)}</span>
    </div>`).join("")
).join("");

// ghost stops: same anchor + edge as the panel, just different widths
document.querySelector(".stops").innerHTML = STOPS.map((w) =>
  `<div class="stop" data-w="${w}" style="--w:${w}px"
     data-⚓️-to="--chat" data-⚓️-align-trailing data-⚓️-stretch-y><span>${w}</span></div>`).join("");
const stopEls = [...document.querySelectorAll(".stop")];

const max = () => Math.max(STOPS[0], view.clientWidth - 72);
const fits = () => STOPS.filter((w) => w <= max());
const nearest = (w) => fits().reduce((a, b) => (Math.abs(b - w) < Math.abs(a - w) ? b : a));

function set(w) {
  view.style.setProperty("--panel-w", `${w}px`);
  const cols = w >= 560 ? "5 columns + header" : w >= 400 ? "4 columns" : "3 columns";
  readout.textContent = `${Math.round(w)}px · ${cols}`;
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
  const r = view.getBoundingClientRect();
  const margin = parseFloat(getComputedStyle(panel).marginInlineEnd) || 0;
  set(Math.min(max(), Math.max(STOPS[0] - 40, r.right - e.clientX - margin)));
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
  const next = { ArrowLeft: i + 1, ArrowUp: i + 1, ArrowRight: i - 1, ArrowDown: i - 1, Home: 0, End: list.length - 1 }[e.key];
  if (next === undefined) return;
  e.preventDefault();
  snap(list[Math.min(list.length - 1, Math.max(0, next))]);
});

addEventListener("resize", () => snap(panel.getBoundingClientRect().width));
set(STOPS[0]);
