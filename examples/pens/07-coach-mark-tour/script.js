// State only: which step we're on. Each step copies the target's anchor name
// and its preferred side/alignment onto the coach + spotlight attributes;
// the library + browser do all the positioning and tweening.
const app = document.querySelector(".app");
const coach = document.getElementById("coach");
const spot = document.querySelector(".spot");
const steps = [...document.querySelectorAll("[data-tour-title]")];
const small = matchMedia("(width < 40rem)");
const $ = (id) => document.getElementById(id);
const ALIGNS = ["⚓️AlignLeading", "⚓️AlignTrailing", "⚓️AlignTop", "⚓️AlignBottom"];
let i = 0;

function show(n) {
  i = Math.max(0, Math.min(n, steps.length - 1));
  const t = steps[i].dataset;
  const side = (small.matches && t.tourSideSm) || t.tourSide;
  const align = (small.matches && t.tourAlignSm) || t.tourAlign;

  coach.dataset["⚓️To"] = spot.dataset["⚓️To"] = t["⚓️Name"];
  coach.dataset["⚓️Side"] = side;
  for (const a of ALIGNS) delete coach.dataset[a];
  coach.dataset["⚓️Align" + align[0].toUpperCase() + align.slice(1)] = "";

  $("coach-step").textContent = i + 1;
  $("coach-total").textContent = steps.length;
  $("coach-title").textContent = t.tourTitle;
  $("coach-body").textContent = t.tourBody;
  $("back").disabled = i === 0;
  $("next").textContent = i === steps.length - 1 ? "Done" : "Next";
  steps[i].scrollIntoView({ block: "nearest", behavior: "smooth" });
}

function start() {
  app.classList.remove("tour-off");
  coach.inert = false;
  $("replay").hidden = true;
  show(0);
  $("next").focus({ preventScroll: true });
}

function end() {
  app.classList.add("tour-off");
  coach.inert = true;
  $("replay").hidden = false;
  $("replay").focus({ preventScroll: true });
}

$("next").onclick = () => (i === steps.length - 1 ? end() : show(i + 1));
$("back").onclick = () => show(i - 1);
$("skip").onclick = end;
$("replay").onclick = start;
coach.addEventListener("keydown", (e) => {
  if (e.key === "Escape") end();
  if (e.key === "ArrowRight") show(i + 1);
  if (e.key === "ArrowLeft") show(i - 1);
});
small.addEventListener("change", () => show(i));
$("xray").onchange = (e) => document.body.classList.toggle("xray", e.target.checked);

start();
