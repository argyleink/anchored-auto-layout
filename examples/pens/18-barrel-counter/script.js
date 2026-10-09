// The only state is the number. Per digit place there are ten slots in a grid; slot k's offset --r from
// the current digit decides which grid track it occupies, so changing the digit reflows the slots instantly.
// Each numeral is data-⚓️-fill on its own slot with glide, so it travels to wherever its slot went.
const MAX = 99_999_999;
const cols = document.querySelector(".cols");
const stage = document.querySelector(".stage");
const input = document.getElementById("num");
const liveBtn = document.getElementById("live");

const places = new Map(); // place -> { col, sep, slots, leaving, timer }
let value = 1234;

const slotName = (p, k) => `--s${p}x${k}`;
const wrap = (k, d) => ((((k - d + 5) % 10) + 10) % 10) - 5; // -5..4: the short way round the drum

function create(p) {
  const hasSep = p > 0 && p % 3 === 0;
  // innerHTML, not setAttribute: the ⚓️ attribute names aren't valid XML Names
  cols.insertAdjacentHTML("beforeend",
    (hasSep
      ? `<span class="sep" data-sep="${p}" data-⚓️-name="--sep${p}">
           <span class="glyph" aria-hidden="true" data-⚓️-to="--sep${p}" data-⚓️-fill data-⚓️-transition="glide">,</span>
         </span>`
      : "") +
    `<div class="col" data-place="${p}"><div class="reel">${
      Array.from({ length: 10 }, (_, k) =>
        `<span class="slot" data-k="${k}" data-⚓️-name="${slotName(p, k)}">
           <span class="glyph" aria-hidden="true" data-⚓️-to="${slotName(p, k)}" data-⚓️-fill data-⚓️-transition="glide">${k}</span>
         </span>`).join("")
    }</div></div>`);
  const col = cols.querySelector(`[data-place="${p}"]`);
  const rec = {
    col,
    sep: hasSep ? cols.querySelector(`[data-sep="${p}"]`) : null,
    slots: [...col.querySelectorAll(".slot")],
    leaving: false,
    timer: 0,
  };
  places.set(p, rec);
  return rec;
}

function setLeaving(rec, leaving) {
  rec.leaving = leaving;
  rec.col.classList.toggle("leaving", leaving);
  rec.sep?.classList.toggle("leaving", leaving);
}

function render() {
  const n = String(value).length;
  for (let p = 0; p < n; p++) {
    const rec = places.get(p) ?? create(p);
    if (rec.leaving) { clearTimeout(rec.timer); setLeaving(rec, false); }
    const d = Math.floor(value / 10 ** p) % 10;
    rec.slots.forEach((slot, k) => {
      const r = wrap(k, d);
      slot.style.setProperty("--r", r);
      slot.toggleAttribute("data-near", Math.abs(r) <= 2);
    });
  }
  for (const [p, rec] of places) {
    if (p < n || rec.leaving) continue;
    setLeaving(rec, true);
    // let the numerals fade out while the row has already closed up, then drop the markup
    rec.timer = setTimeout(() => {
      rec.col.remove(); rec.sep?.remove(); places.delete(p);
    }, 700);
  }
  const text = value.toLocaleString("en-US");
  stage.setAttribute("aria-label", text);
  if (document.activeElement !== input) input.value = value;
}

function set(v) {
  value = Math.min(MAX, Math.max(0, Math.round(v)));
  render();
}

input.addEventListener("input", () => { if (input.value !== "") set(+input.value); });
input.addEventListener("blur", () => { input.value = value; });

document.querySelector(".steps").addEventListener("click", (e) => {
  const b = e.target.closest("[data-step]");
  if (b) set(value + +b.dataset.step);
});

document.getElementById("random").addEventListener("click", () => {
  // a random number with a random digit count, so places appear and disappear too
  const digits = 1 + Math.floor(Math.random() * 7);
  set(Math.floor(Math.random() * 10 ** digits));
});

// Live: a ticker that mostly counts one way, sometimes turns around, sometimes jumps
let timer = 0;
let dir = 1;
function tick() {
  if (Math.random() < 0.18) dir = -dir;
  const step = [1, 1, 1, 2, 3, 7, 12, 48, 130][Math.floor(Math.random() * 9)];
  if ((dir > 0 && value + step > MAX) || (dir < 0 && value - step < 0)) dir = -dir;
  set(value + dir * step);
}
liveBtn.addEventListener("click", () => {
  const on = liveBtn.getAttribute("aria-pressed") !== "true";
  liveBtn.setAttribute("aria-pressed", on);
  clearInterval(timer);
  if (on) { tick(); timer = setInterval(tick, 650); }
});

render();
