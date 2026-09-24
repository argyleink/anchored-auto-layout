// State only: who "you" are, who's typing, which messages exist.
// Where anything sits is data-⚓️-side="before|after" around a spine dot.
const SIDE = "data-⚓️-side";
const log = document.getElementById("log");
const slot = log.querySelector(".slot");
const typing = document.getElementById("typing");
const chat = document.getElementById("chat");
const swapBtn = document.getElementById("swap");
const input = document.getElementById("msg");

let you = "sam";
const other = () => (you === "sam" ? "riley" : "sam");
const label = { riley: "Riley", sam: "Sam" };
const sideOf = (person) => (person === you ? "after" : "before");

const script = [
  ["sam", "ok but what happens in RTL"],
  ["riley", "before/after are logical, so it mirrors for free"],
  ["sam", "and the typing dots?"],
  ["riley", "anchored to the slot after the last message. watch them glide"],
  ["sam", "hit swap seats, I want to see the bubbles swing"],
  ["riley", "one attribute value per bubble. that's the whole trick"],
];

function applySides() {
  for (const row of log.querySelectorAll(".row[data-from]")) {
    row.querySelector(".bubble").setAttribute(SIDE, sideOf(row.dataset.from));
  }
  if (typing.dataset.person) typing.setAttribute(SIDE, sideOf(typing.dataset.person));
  const before = document.getElementById("name-before");
  const after = document.getElementById("name-after");
  before.textContent = label[other()];
  before.dataset.person = other();
  after.textContent = `${label[you]} (you)`;
  after.dataset.person = you;
  input.placeholder = `Say something as ${label[you]}…`;
}

function addMessage(from, text) {
  const row = document.createElement("li");
  row.className = "row";
  row.dataset.from = from;
  row.dataset.msg = text;
  row.setAttribute("data-⚓️-scope-name", "--node");
  row.innerHTML = `<span class="node" data-⚓️-name="--node"></span>`;
  const bubble = document.createElement("p");
  bubble.className = "bubble";
  for (const [k, v] of [["to", "--node"], ["side", sideOf(from)], ["align-top", ""], ["tween", ""], ["transition", "morph"], ["morph-from", ""]]) {
    bubble.setAttribute(`data-⚓️-${k}`, v);
  }
  bubble.innerHTML = `<span class="who">${label[from]}: </span>`;
  bubble.append(text);
  row.append(bubble);
  log.insertBefore(row, slot);
  // keep the demo light
  const rows = log.querySelectorAll(".row[data-from]");
  if (rows.length > 24) rows[0].remove();
  slot.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}

function setTyping(person) {
  if (!person) {
    typing.dataset.state = "idle";
    return;
  }
  typing.dataset.person = person;
  typing.setAttribute(SIDE, sideOf(person));
  typing.dataset.state = "typing";
}

swapBtn.addEventListener("click", () => {
  you = other();
  swapBtn.setAttribute("aria-pressed", String(you === "riley"));
  applySides();
});

document.getElementById("composer").addEventListener("submit", (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  addMessage(you, text);
  input.value = "";
});

// scripted conversation on a loop
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  applySides();
  for (let i = 0; ; i = (i + 1) % script.length) {
    const [from, text] = script[i];
    await wait(900);
    setTyping(from);
    await wait(1400 + text.length * 18);
    setTyping(null);
    addMessage(from, text);
    await wait(1200);
  }
})();
