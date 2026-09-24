// State only: a newest-first list of toasts and the chosen corner. relink()
// rewrites anchor names/sides; the library + browser place and tween them.
const layer = document.getElementById("toasts");
const tpl = document.getElementById("toast-tpl");
const MAX = 4;
const MESSAGES = [
  ["✓", "Saved", "All changes synced."],
  ["↑", "Upload complete", "3 files, 4.2 MB."],
  ["⧉", "Link copied", "Paste it anywhere."],
  ["✦", "New comment", "Mara replied on “Q3 plan”."],
  ["↺", "Restored", "Version from 10:42 is back."],
  ["☾", "Focus on", "Notifications muted for 1h."],
];
let stack = []; // newest first
let n = 0;

const corner = () => document.querySelector('input[name="corner"]:checked').value;

function relink() {
  const c = document.querySelector(`[data-⚓️-name="${corner()}"]`).dataset;
  const align = "⚓️Align" + c.toastAlign[0].toUpperCase() + c.toastAlign.slice(1);
  stack.forEach((t, i) => {
    t.dataset["⚓️To"] = i === 0 ? corner() : stack[i - 1].dataset["⚓️Name"];
    t.dataset["⚓️Side"] = c.toastSide;
    delete t.dataset["⚓️AlignLeading"];
    delete t.dataset["⚓️AlignTrailing"];
    t.dataset[align] = "";
  });
}

function toast() {
  const [icon, title, body] = MESSAGES[n % MESSAGES.length];
  const t = tpl.content.firstElementChild.cloneNode(true);
  t.dataset["⚓️Name"] = `--toast-${++n}`;
  t.dataset["⚓️MorphFrom"] = corner(); // grow out of the corner dot
  t.querySelector(".icon").textContent = icon;
  t.querySelector("strong").textContent = title;
  t.querySelector(".text span").textContent = body;
  t.querySelector(".close").onclick = () => dismiss(t);
  t.querySelector(".timer").addEventListener("animationend", () => dismiss(t));
  stack.unshift(t);
  relink();
  layer.prepend(t);
  stack.slice(MAX).forEach(dismiss);
}

function dismiss(t) {
  if (t.classList.contains("leaving")) return;
  t.classList.add("leaving");
  t.querySelector(".card").addEventListener("transitionend", () => {
    stack = stack.filter((x) => x !== t);
    t.remove();
    relink(); // the toast behind it re-anchors and glides into the gap
  }, { once: true });
}

document.getElementById("toast").onclick = toast;
document.getElementById("burst").onclick = () => [0, 180, 360].forEach((d) => setTimeout(toast, d));
document.querySelectorAll('input[name="corner"]').forEach((r) => (r.onchange = relink));
document.querySelectorAll(".corner").forEach((b) => (b.onclick = () => {
  document.querySelector(`input[value="${b.dataset["⚓️Name"]}"]`).checked = true;
  relink();
}));
document.getElementById("xray").onchange = (e) => document.body.classList.toggle("xray", e.target.checked);

toast();
