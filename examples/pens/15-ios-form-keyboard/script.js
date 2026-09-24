// State only: mode, size class, keyboard visibility, priority, inspector.
// Every geometry change is an attribute swap (activating a different
// constraint); the browser resolves where things go.
const A = (k) => `data-⚓️-${k}`;
const $ = (id) => document.getElementById(id);
const screen = $("scr");
const form = $("sv");
const inputs = [...form.querySelectorAll(".field input")];
const REGULAR = matchMedia("(min-width: 760px)");
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)");

const state = {
  mode: "signup",
  regular: REGULAR.matches,
  hardware: REGULAR.matches, // regular width assumes a hardware keyboard
  kb: false,
  valueWins: false,
  inspector: false,
};

// replace one set of constraint attributes with another
function constrain(el, keys, values) {
  for (const k of keys) el.removeAttribute(A(k));
  for (const [k, v] of Object.entries(values)) el.setAttribute(A(k), v);
}

function applyConstraints() {
  const { mode, regular, valueWins } = state;
  const signup = mode === "signup";
  screen.dataset.mode = mode;

  // login hides the name field + hint, so their dependants re-anchor
  $("fEmail").setAttribute(A("below"), signup ? "--name" : "--hdrp");
  constrain($("hdra"), ["below", "align-leading", "align-top", "after"], regular
    ? { "align-top": "--hdrp", after: "--name" }
    : { below: signup ? "--hint" : "--pw", "align-leading": "--margins" });
  $("summary").setAttribute(A("sync-width"), regular ? "--name" : "--margins");
  constrain($("cta"), ["pin-x", "align-leading", "sync-width"], regular
    ? { "align-leading": "--name", "sync-width": "--name" }
    : { "pin-x": "" });
  constrain($("inspector"), ["side", "align-leading", "align-bottom", "stretch-x", "to"], regular
    ? { to: "--cbtn", side: "below", "align-leading": "" }
    : { to: "--scr", "align-bottom": "", "stretch-x": "" });

  // compression resistance: which of label/detail sizes to fit, which truncates
  for (const row of form.querySelectorAll(".row[data-⚓️-scope]")) {
    const lbl = row.querySelector(".lbl");
    const val = row.querySelector(".detail");
    constrain(val, ["after"], valueWins ? {} : { after: "--lbl" });
    constrain(lbl, ["pin-leading", "pin-y", "before"], valueWins
      ? { "pin-leading": "", "pin-y": "", before: "--val" } : {});
  }

  // the segmented control's selection pill fills the chosen segment
  $("pill").setAttribute(A("fill"), signup ? "--seg-a" : "--seg-b");
  $("segA").setAttribute("aria-checked", signup);
  $("segB").setAttribute("aria-checked", !signup);
  for (const el of [$("fName"), $("hint")]) el.inert = !signup;

  const title = signup ? "Create account" : "Welcome back";
  $("title").textContent = title;
  $("navTitle").textContent = title;
  $("sub").textContent = signup
    ? "One login for every dashboard. Tap a field to raise the keyboard."
    : "Log in with your email. The name field is hidden, so email re-anchors to the header.";
  $("cta").textContent = signup ? "Create account" : "Log in";
  $("fPw").querySelector("input").autocomplete = signup ? "new-password" : "current-password";

  const soft = !state.hardware;
  for (const i of inputs) i.inputMode = soft ? "none" : "";
  $("kbtn").setAttribute("aria-pressed", soft && regular);
  renderInspector();
}

// ---------- simulated keyboard ----------
const LAYERS = {
  abc: ["qwertyuiop", "asdfghjkl", "⇧zxcvbnm⌫", ["123", "space", "@", ".", "return"]],
  num: ["1234567890", "-/:;()$&\"", "#_+=!?'⌫", ["ABC", "space", "@", ".", "return"]],
};
let layer = "abc";
let shift = false;

function buildKeys() {
  const keys = $("kbKeys");
  keys.replaceChildren();
  LAYERS[layer].forEach((row, r) => {
    const div = document.createElement("div");
    div.className = `kb-row${r === 1 && layer === "abc" ? " mid" : ""}`;
    for (const k of Array.isArray(row) ? row : [...row]) {
      const b = document.createElement("button");
      b.type = "button";
      b.tabIndex = -1;
      b.className = "key";
      b.dataset.key = k;
      if (["⇧", "⌫", "123", "ABC"].includes(k)) b.classList.add("fn");
      if (k === "space") b.classList.add("space");
      if (k === "return") {
        b.classList.add("go");
        b.textContent = document.activeElement === inputs.at(-1) ? "go" : "next";
      } else {
        b.textContent = k.length === 1 && shift ? k.toUpperCase() : k;
      }
      div.append(b);
    }
    keys.append(div);
  });
}

function suggestions() {
  const f = document.activeElement?.name;
  const list = f === "email" ? ["you@example.com", "@icloud.com", "@gmail.com"]
    : f === "name" ? ["Dork", "Adam", "Nerdy"]
    : f === "password" ? ["Strong Password", "hunter2", "Hide"] : ["", "", "Hide"];
  $("kbSuggest").replaceChildren(...list.map((s) => {
    const b = document.createElement("button");
    b.type = "button";
    b.tabIndex = -1;
    b.textContent = s;
    b.dataset.suggest = s;
    return b;
  }));
}

function type(text) {
  const el = document.activeElement;
  if (!inputs.includes(el)) return;
  const s = el.selectionStart ?? el.value.length;
  const e = el.selectionEnd ?? el.value.length;
  if (text === null) {
    if (s === e && s > 0) el.setRangeText("", s - 1, s, "end");
    else el.setRangeText("", s, e, "end");
  } else {
    el.setRangeText(text, s, e, "end");
  }
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

const kb = $("kb");
// keep focus in the field while tapping keys
kb.addEventListener("pointerdown", (e) => e.preventDefault());
kb.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const el = document.activeElement;
  if (b.dataset.suggest !== undefined) {
    const s = b.dataset.suggest === "Strong Password" ? "xT9q-vB2m-Pk4R" : b.dataset.suggest;
    if (!inputs.includes(el) || !s || s === "Hide") return el.blur();
    el.value = s.startsWith("@") ? el.value.replace(/@.*$/, "") + s : s;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    return;
  }
  const k = b.dataset.key;
  if (k === "⇧") { shift = !shift; return buildKeys(); }
  if (k === "123" || k === "ABC") { layer = layer === "abc" ? "num" : "abc"; return buildKeys(); }
  if (k === "⌫") return type(null);
  if (k === "space") return type(" ");
  if (k === "return") {
    const i = inputs.indexOf(el);
    const next = inputs.slice(i + 1).find((n) => !n.closest("[inert]"));
    return next ? next.focus() : form.requestSubmit();
  }
  type(shift ? k.toUpperCase() : k);
  if (shift) { shift = false; buildKeys(); }
});

function setKeyboard(show) {
  show = show && !state.hardware;
  if (state.kb === show) return;
  state.kb = show;
  screen.dataset.kb = show ? "shown" : "hidden";
  renderInspector();
  if (REDUCED.matches) requestAnimationFrame(revealFocused);
}

// once the guide has settled, keep the focused field visible (UIKit adjusts
// the scroll view's content offset the same way)
function revealFocused() {
  const el = document.activeElement;
  if (inputs.includes(el)) el.closest(".field").scrollIntoView({ block: "nearest", behavior: REDUCED.matches ? "auto" : "smooth" });
}
$("kbd").addEventListener("transitionend", (e) => {
  if (e.propertyName === "block-size" || e.propertyName === "height") revealFocused();
});

form.addEventListener("focusin", (e) => {
  if (!inputs.includes(e.target)) return;
  buildKeys();
  suggestions();
  if (state.kb) revealFocused();
  setKeyboard(true);
});
// tapping an already-focused field brings a dismissed keyboard back
form.addEventListener("click", (e) => { if (inputs.includes(e.target)) setKeyboard(true); });
form.addEventListener("focusout", (e) => {
  if (!inputs.includes(e.relatedTarget)) setKeyboard(false);
});

// ---------- state wiring ----------
for (const b of [$("segA"), $("segB")]) {
  b.addEventListener("click", () => { state.mode = b.dataset.mode; applyConstraints(); });
}
$("seg").addEventListener("keydown", (e) => {
  if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
  state.mode = state.mode === "signup" ? "login" : "signup";
  applyConstraints();
  $(state.mode === "signup" ? "segA" : "segB").focus();
});
$("prio").addEventListener("change", (e) => { state.valueWins = e.target.checked; applyConstraints(); });
$("kbtn").addEventListener("click", () => { state.hardware = !state.hardware; applyConstraints(); });

const mirror = { name: "dName", email: "dEmail" };
form.addEventListener("input", (e) => {
  const id = mirror[e.target.name];
  if (id) $(id).textContent = e.target.value || "Not set";
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  document.activeElement?.blur();
  setKeyboard(false);
  const cta = $("cta");
  cta.dataset.done = "";
  cta.textContent = state.mode === "signup" ? "✓ Account created" : "✓ Logged in";
  setTimeout(() => { delete cta.dataset.done; applyConstraints(); }, 1600);
});

REGULAR.addEventListener("change", () => {
  state.regular = REGULAR.matches;
  state.hardware = REGULAR.matches;
  setKeyboard(false);
  applyConstraints();
});

// ---------- constraints inspector ----------
const insp = $("inspector");
function spec() {
  const { regular: R, kb: K, valueWins: V } = state;
  const S = state.mode === "signup";
  const w = R ? "0.5 × margins.width − 18" : "1.0 × margins.width";
  return [
    ["kbd", "keyboardLayoutGuide", K
      ? ["guide.top = keyboard.top   (keyboard shown)", "guide.leading/trailing/bottom = superview"]
      : ["guide.top = safeArea.bottom   (keyboard hidden)", "guide.leading/trailing/bottom = superview"]],
    ["cta", "primaryButton", [
      "button.bottom = keyboardLayoutGuide.top − 8",
      ...(R ? ["button.leading = name.leading", "button.width = name.width"]
            : ["button.leading = superview.leading + 20", "button.trailing = superview.trailing − 20"]),
      "button.height = 50"]],
    ["sv", "scrollView", [
      "scrollView.top = safeArea.top",
      "scrollView.bottom = keyboardLayoutGuide.top",
      "scrollView.leading/trailing = superview",
      "contentInset = (top: 44, bottom: 96)"]],
    ["nav", "navigationBar", ["navBar.top = safeArea.top", "navBar.leading/trailing = superview", "navBar.height = 44"]],
    ["margins", "layoutMarginsGuide", [`margins.leading = superview.leading + ${R ? 40 : 20}`, `margins.trailing = superview.trailing − ${R ? 40 : 20}`]],
    ["title", "largeTitle", ["title.top = contentLayoutGuide.top + 48", "title.leading = margins.leading"]],
    ["sub", "subtitle", ["subtitle.top = title.bottom + 6", "subtitle.leading = title.leading", `subtitle.width = ${w}`]],
    ["seg", "segmentedControl", [
      "segmented.top = subtitle.bottom + 20", "segmented.leading = margins.leading", `segmented.width = ${w}`,
      "segment[0].width = segment[1].width   (fillEqually)", `selection.edges = segment[${S ? 0 : 1}].edges`]],
    ["fName", "nameField", S
      ? ["name.top = profileHeader.bottom + 8", "name.leading = margins.leading", `name.width = ${w}`]
      : ["name.isHidden = true", "name.leading = margins.leading", `name.width = ${w}`]],
    ["fEmail", "emailField", [
      S ? "email.top = name.bottom + 8" : "email.top = profileHeader.bottom + 8   (re-anchored)",
      "email.leading = name.leading", "email.width = name.width"]],
    ["fPw", "passwordField", ["password.top = email.bottom + 8", "password.leading = email.leading", "password.width = email.width"]],
    ["hdra", "previewHeader", R
      ? ["header.top = profileHeader.top", "header.leading = name.trailing + 36 + 16"]
      : [S ? "header.top = hint.bottom + 28" : "header.top = password.bottom + 28   (hint hidden)", "header.leading = margins.leading + 16"]],
    ["summary", "previewTable", ["table.top = header.bottom + 6", "table.leading = header.leading − 16", R ? "table.width = name.width" : "table.width = margins.width"]],
    ["rowTz", "row: label ↔ detail", V
      ? ["detail.trailing = row.trailingMargin", "detail.width ≤ row.width − 104", "label.leading = row.leadingMargin",
         "label.trailing = detail.leading − 8",
         "detail  hugging 251  compressionResistance 751", "label   hugging 250  compressionResistance 750  ← truncates"]
      : ["label.leading = row.leadingMargin", "detail.leading = label.trailing + 8", "detail.trailing = row.trailingMargin",
         "label   hugging 251  compressionResistance 751", "detail  hugging 250  compressionResistance 750  ← truncates"]],
  ];
}

function renderInspector() {
  if (!state.inspector) return;
  const list = $("inspList");
  list.replaceChildren(...spec().map(([id, name, lines]) => {
    const li = document.createElement("li");
    li.tabIndex = 0;
    li.dataset.for = id;
    const b = document.createElement("b");
    b.textContent = name;
    li.append(b, ...lines.map((l) => {
      const c = document.createElement("code");
      c.textContent = l;
      if (/keyboardLayoutGuide.top|re-anchored|keyboard shown|← truncates/.test(l)) c.className = "active";
      return c;
    }));
    return li;
  }));
}

function highlight(id) {
  for (const el of screen.querySelectorAll("[data-hl]")) el.removeAttribute("data-hl");
  if (id) $(id)?.setAttribute("data-hl", "");
}
const list = $("inspList");
list.addEventListener("pointerover", (e) => highlight(e.target.closest("li")?.dataset.for));
list.addEventListener("pointerleave", () => highlight());
list.addEventListener("focusin", (e) => highlight(e.target.closest("li")?.dataset.for));
list.addEventListener("focusout", () => highlight());

function setInspector(open) {
  state.inspector = open;
  $("cbtn").setAttribute("aria-pressed", open);
  if (open) { screen.dataset.xray = ""; renderInspector(); insp.showPopover(); }
  else { delete screen.dataset.xray; insp.hidePopover(); highlight(); }
}
$("cbtn").addEventListener("click", () => setInspector(!state.inspector));
$("inspClose").addEventListener("click", () => setInspector(false));
insp.addEventListener("keydown", (e) => { if (e.key === "Escape") { setInspector(false); $("cbtn").focus(); } });

buildKeys();
suggestions();
applyConstraints();
