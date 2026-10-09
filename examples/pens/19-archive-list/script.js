// The only thing a click does is set data-archived on a slot (CSS gives that slot height 0).
// Every card is data-⚓️-fill on its slot with glide, so the list reflows instantly and the cards follow.
const MAILS = [
  ["Priya Raman", "Design review notes", "Thanks for the walkthrough, a few thoughts on the spacing scale before we ship…", "9:41", 330],
  ["GitHub", "[anchored-auto-layout] PR #42 merged", "argyleink merged pull request #42 into main. View the diff and release notes…", "9:12", 260],
  ["Marcus Lee", "Lunch Thursday?", "I'm free around noon if you want to try the new ramen place on Pine, my treat…", "8:50", 20],
  ["Netlify", "Deploy succeeded for beer-dashboard", "Your site is live. Build time 18s. Production deploy from branch main…", "8:31", 175],
  ["Sierra", "Soccer pickup schedule", "Ollie's practice moved to 5:30 this week, and Link has a game Saturday morning…", "Yesterday", 345],
  ["Tomás Ortega", "Re: conference talk abstract", "Love the anchor positioning angle, can you cut it to 150 words by Friday?…", "Yesterday", 130],
  ["Chrome Platform", "What's new in Chrome 140", "Scroll-driven animations, new anchor() functions and more from the latest release…", "Mon", 210],
  ["Dr. Okafor's office", "Appointment reminder", "This is a reminder of your appointment on Tuesday at 2:15 PM. Reply C to confirm…", "Mon", 95],
  ["Robbie", "Episode outline", "Dropped the outline in the shared doc, let's talk guests on the next call…", "Sun", 280],
];

const list = document.querySelector(".list");
const undoBtn = document.getElementById("undo");
const resetBtn = document.getElementById("reset");
const readout = document.getElementById("readout");

const ICON = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v4H3z"/><path d="M5 9v10h14V9"/><path d="M10 13h4"/></svg>`;

// innerHTML, not setAttribute: the ⚓️ attribute names aren't valid XML Names
list.innerHTML = MAILS.map(([who, subject, preview, when, hue], i) => `
  <div class="slot" data-i="${i}" data-⚓️-name="--m${i}">
    <article class="card" data-⚓️-to="--m${i}" data-⚓️-fill data-⚓️-transition="glide">
      <span class="avatar" style="--h:${hue}" aria-hidden="true">${who[0]}</span>
      <div class="text"><b>${who}</b><span class="subject">${subject}</span><span class="preview">${preview}</span></div>
      <time>${when}</time>
      <button class="archive" type="button" aria-label="Archive: ${subject}">${ICON}</button>
    </article>
  </div>`).join("") + `
  <div class="slot empty" data-⚓️-name="--empty">
    <div class="card" data-⚓️-to="--empty" data-⚓️-fill data-⚓️-transition="glide"><p>Inbox zero. Nothing left to archive.</p></div>
  </div>`;

const slots = [...list.querySelectorAll(".slot:not(.empty)")];
const stack = []; // archive order, for Undo

function update(msg) {
  const left = slots.filter((s) => !s.hasAttribute("data-archived")).length;
  readout.textContent = msg ?? `${left} in inbox`;
  undoBtn.disabled = resetBtn.disabled = stack.length === 0;
}

function archive(slot) {
  const next = slots.slice(slots.indexOf(slot) + 1).find((s) => !s.hasAttribute("data-archived"))
    ?? [...slots].reverse().find((s) => s !== slot && !s.hasAttribute("data-archived"));
  slot.toggleAttribute("data-archived", true);
  slot.inert = true;
  stack.push(slot);
  update(`Archived: ${slot.querySelector(".subject").textContent}`);
  // keep keyboard focus moving through the list instead of falling off the page
  (next?.querySelector(".archive") ?? undoBtn).focus();
}

function restore(slot) {
  slot.removeAttribute("data-archived");
  slot.inert = false;
}

list.addEventListener("click", (e) => {
  const btn = e.target.closest(".archive");
  if (btn) archive(btn.closest(".slot"));
});
undoBtn.addEventListener("click", () => {
  const s = stack.pop();
  if (s) restore(s);
  update();
});
resetBtn.addEventListener("click", () => {
  while (stack.length) restore(stack.pop());
  update();
});

update();
