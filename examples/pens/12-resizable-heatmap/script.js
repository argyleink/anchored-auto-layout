// Builds a year of fake data and handles pointer/keyboard state.
// No position maths: every square, label, handle and tooltip is placed by
// data-⚓️-* attributes. The handle only changes the frame's width.
const weeksEl = document.getElementById("weeks");
const monthsEl = document.getElementById("months");
const tip = document.getElementById("tip");
const tipText = tip.querySelector(".tip-text");
const frame = document.querySelector(".frame");
const handle = document.querySelector(".handle");

// ---------- data (seeded, so it looks the same every load) ----------
let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const fmt = new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric" });
const monthFmt = new Intl.DateTimeFormat("en", { month: "short" });
const start = new Date(2024, 11, 29); // the Sunday before 1 Jan 2025
const days = [];
let total = 0;

for (let w = 0; w < 53; w++) {
  const week = document.createElement("div");
  week.className = "week";
  for (let d = 0; d < 7; d++) {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + w * 7 + d);
    const inYear = date.getFullYear() === 2025;
    const weekend = d === 0 || d === 6;
    const burst = Math.sin(w / 4.3) * 0.5 + 0.5;
    const r = rand();
    const count = !inYear ? 0 : Math.max(0, Math.round((weekend ? 1.5 : 6) * burst * r * 2.2 + (r > 0.93 ? 9 : 0) - 1));
    total += count;
    const level = count === 0 ? 0 : count < 3 ? 1 : count < 6 ? 2 : count < 9 ? 3 : 4;

    if (inYear && date.getDate() === 1) {
      // the week holding the 1st becomes that month's anchor
      const name = `--m${date.getMonth()}`;
      week.setAttribute("data-⚓️-name", name);
      const label = document.createElement("span");
      label.className = "month";
      label.textContent = monthFmt.format(date);
      label.setAttribute("aria-hidden", "true");
      label.setAttribute("data-⚓️-to", name);
      label.setAttribute("data-⚓️-side", "above");
      label.setAttribute("data-⚓️-align-leading", "");
      label.setAttribute("data-⚓️-transition", "glide");
      monthsEl.append(label);
    }

    const cell = document.createElement("div");
    cell.className = "day";
    cell.setAttribute("data-⚓️-name", "--day");
    cell.setAttribute("data-⚓️-scope-name", "--day");
    const sq = document.createElement("span");
    sq.className = "sq";
    sq.dataset.l = level;
    if (!inYear) sq.dataset.pad = "";
    sq.setAttribute("data-⚓️-to", "--day");
    sq.setAttribute("data-⚓️-fill", "");
    sq.setAttribute("data-⚓️-transition", "glide");
    sq.dataset.label = `${count === 0 ? "No" : count} contribution${count === 1 ? "" : "s"} · ${fmt.format(date)}`;
    cell.append(sq);
    week.append(cell);
    days.push(sq);
  }
  weeksEl.append(week);
}
document.getElementById("total").textContent = `${total.toLocaleString("en")} contributions in 2025`;

// ---------- the tooltip: move the --hot anchor name, nothing else ----------
let hot = null;
function setHot(sq) {
  if (hot === sq) return;
  hot?.removeAttribute("data-⚓️-name");
  hot = sq;
  if (!sq) { tip.hidden = true; return; }
  sq.setAttribute("data-⚓️-name", "--hot");
  tipText.textContent = sq.dataset.label;
  tip.hidden = false;
}
tip.hidden = true;
weeksEl.addEventListener("pointerover", (e) => { if (e.target.matches(".sq:not([data-pad])")) setHot(e.target); });
weeksEl.addEventListener("pointerleave", () => { if (document.activeElement !== weeksEl) setHot(null); });
weeksEl.addEventListener("focus", () => setHot(hot ?? days.find((d) => !("pad" in d.dataset))));
weeksEl.addEventListener("blur", () => setHot(null));
weeksEl.addEventListener("keydown", (e) => {
  const step = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 }[e.key];
  if (!step || !hot) return;
  e.preventDefault();
  const next = days[days.indexOf(hot) + step];
  if (next && !("pad" in next.dataset)) setHot(next);
});

// ---------- the handle: pointer drag / arrow keys change the frame width ----------
const minW = 160;
const setWidth = (w) => {
  frame.style.inlineSize = `${Math.max(minW, Math.min(w, frame.parentElement.clientWidth - 24))}px`;
};
handle.addEventListener("pointerdown", (e) => {
  handle.setPointerCapture(e.pointerId);
  const x0 = e.clientX, w0 = frame.offsetWidth;
  const dir = getComputedStyle(frame).direction === "rtl" ? -1 : 1;
  const move = (ev) => setWidth(w0 + (ev.clientX - x0) * dir);
  handle.addEventListener("pointermove", move);
  handle.addEventListener("pointerup", () => handle.removeEventListener("pointermove", move), { once: true });
});
handle.addEventListener("keydown", (e) => {
  const d = { ArrowLeft: -40, ArrowRight: 40 }[e.key];
  if (!d) return;
  e.preventDefault();
  setWidth(frame.offsetWidth + d);
});
