<script>
  // ---------- 1. Chat: a typing indicator that re-anchors as it grows ----------
  // The messages themselves stay in normal flow (a real scrolling list
  // needs that) - the anchor-positioning showcase is the typing
  // indicator, which re-targets to whichever message is currently last
  // and morphs in fresh each time, impossible to fake with flex/grid
  // alone since the anchor itself keeps changing identity.
  let chatMessages = $state([
    { id: 1, from: "them", text: "did you see the new anchor demo?" },
    { id: 2, from: "me", text: "pulling it up now" },
  ]);
  let chatNextId = 3;
  let chatShowTyping = $state(false);
  let chatWindowEl;

  function chatScrollToEnd() {
    requestAnimationFrame(() => chatWindowEl?.scrollTo({ top: chatWindowEl.scrollHeight, behavior: "smooth" }));
  }

  function chatSend() {
    chatShowTyping = true;
    chatScrollToEnd();
    setTimeout(() => {
      chatShowTyping = false;
      chatMessages = [...chatMessages, { id: chatNextId++, from: "them", text: "anchored, not flexed ⚓️" }];
      chatScrollToEnd();
    }, 900);
  }

  let chatLastId = $derived(chatMessages[chatMessages.length - 1]?.id);

  // ---------- 2. Toasts: fixed marker slots, so a dismissed toast never ----------
  // breaks another toast's anchor (chaining live-created popovers to each
  // OTHER would break the moment one in the middle closes - display:none
  // makes an anchor unavailable to whatever was anchored to it).
  const toastCopy = ["Layout saved ⚓️", "New comment on your post", "Sync complete", "3 new followers"];
  let toastSlots = $state([
    { open: false, text: "" },
    { open: false, text: "" },
    { open: false, text: "" },
  ]);
  let toastNextSlot = 0;
  let toastMsgIndex = 0;
  let toastEls = [];

  function toastShow() {
    const slot = toastNextSlot;
    toastNextSlot = (toastNextSlot + 1) % 3;
    toastSlots[slot] = { open: true, text: toastCopy[toastMsgIndex % toastCopy.length] };
    toastMsgIndex++;
    setTimeout(() => {
      toastSlots[slot] = { ...toastSlots[slot], open: false };
    }, 2600);
  }

  $effect(() => {
    toastSlots.forEach((s, i) => {
      const el = toastEls[i];
      if (!el) return;
      if (s.open && !el.matches(":popover-open")) el.showPopover();
      else if (!s.open && el.matches(":popover-open")) el.hidePopover();
    });
  });

  // ---------- 3. Segmented control: a sliding indicator (iOS Auto Layout) ----------
  const segments = ["Day", "Week", "Month"];
  let activeSegment = $state(0);

  // ---------- 4. Corner badge (iOS Auto Layout) ----------
  let badgeCount = $state(3);

  // ---------- 5. Coach-mark tour: one tooltip, retargeted between ----------
  // completely different DOM elements - the part flex/grid genuinely
  // cannot do without JS computing coordinates.
  const tourStops = [
    { target: "--tour-search", copy: "Search anything from here." },
    { target: "--tour-bell", copy: "Notifications land here." },
    { target: "--tour-avatar", copy: "Your profile lives here." },
  ];
  let tourStep = $state(-1);
  let tourOpen = $derived(tourStep >= 0);
  // Which real, working attribute the tooltip uses (data-⚓️-below or
  // data-⚓️-above) - decided in JS, not by data-⚓️-try. Confirmed live
  // (see SPEC.md, "position-try-fallbacks does not re-evaluate on
  // scroll"): the browser's own fallback logic only ever checks overflow
  // against the anchor's UNSCROLLED position, so it silently never
  // triggers once the page has scrolled at all - which is the normal
  // case for a demo this far down the page. There's no CSS-only
  // workaround (confirmed: neither re-showing the element nor toggling
  // the data-⚓️-try attribute forces a fresh, scroll-aware check either).
  // This still uses the library's real anchor()-based below/above CSS
  // for the actual positioning math - JS only decides which one, via a
  // real getBoundingClientRect() check, same as any floating-ui-style
  // library has to when a browser's native collision API falls short.
  let tourSide = $state("below");
  let tourTooltipEl;

  function checkTourFlip() {
    if (!tourTooltipEl) return;
    const r = tourTooltipEl.getBoundingClientRect();
    const overflowsBottom = r.bottom > window.innerHeight;
    const overflowsTop = r.top < 0;
    if (tourSide === "below" && overflowsBottom) tourSide = "above";
    else if (tourSide === "above" && overflowsTop) tourSide = "below";
  }

  function tourStart() {
    tourStep = 0;
    tourSide = "below";
  }
  function tourNext() {
    tourStep = tourStep + 1 >= tourStops.length ? -1 : tourStep + 1;
    tourSide = "below";
  }

  $effect(() => {
    // reading tourStep (not just tourOpen) keeps this effect re-running
    // on every "Next" click too, not just the initial open - each step
    // retargets to a new anchor and needs its own fresh check.
    void tourStep;
    if (!tourOpen) return;
    // Every retarget re-triggers data-⚓️-transition="morph" (inset/width/
    // height/position-area/translate, all 0.5s - anchored-auto-layout.css
    // section 9), so the tooltip's geometry is still animating for half a
    // second after this effect fires. Checking on the very next frame
    // (confirmed live) catches a mid-transition, not-yet-settled rect and
    // makes the wrong call. 550ms clears the transition first.
    const settleTimer = setTimeout(checkTourFlip, 550);
    window.addEventListener("scroll", checkTourFlip, { passive: true });
    return () => {
      clearTimeout(settleTimer);
      window.removeEventListener("scroll", checkTourFlip);
    };
  });
</script>

<div class="power-examples">
  <!-- 1. Chat -->
  <div class="example">
    <h3>Scrollable chat, live-anchored typing indicator</h3>
    <p>The indicator re-targets to whichever message is last and morphs in fresh — the anchor itself changes identity every send.</p>
    <div class="chat-demo" data-⚓️-root>
      <div class="chat-window" bind:this={chatWindowEl}>
        {#each chatMessages as m (m.id)}
          <div class="chat-bubble" class:me={m.from === "me"} data-⚓️-name={m.id === chatLastId ? "--chat-last" : undefined}>
            {m.text}
          </div>
        {/each}
      </div>
      {#if chatShowTyping}
        <div
          class="chat-typing"
          data-⚓️-to="--chat-last"
          data-⚓️-below
          data-⚓️-align-leading
          data-⚓️-transition="morph"
          data-⚓️-morph-from
        >
          <span></span><span></span><span></span>
        </div>
      {/if}
    </div>
    <button class="example-btn" type="button" onclick={chatSend}>Send a message</button>
  </div>

  <!-- 2. Toasts -->
  <div class="example">
    <h3>Notification stack</h3>
    <p>Each toast is a real <code>[popover]</code>, anchored to its own fixed slot marker and morphed in — top-layer, tethered to an arbitrary DOM point.</p>
    <div class="toast-demo" data-⚓️-root>
      <div class="toast-slots">
        <span class="toast-slot" data-⚓️-name="--toast-slot-0"></span>
        <span class="toast-slot" data-⚓️-name="--toast-slot-1"></span>
        <span class="toast-slot" data-⚓️-name="--toast-slot-2"></span>
      </div>
      {#each toastSlots as slot, i}
        <div
          class="toast"
          popover="manual"
          bind:this={toastEls[i]}
          data-⚓️-to={`--toast-slot-${i}`}
          data-⚓️-align-top
          data-⚓️-align-trailing
          data-⚓️-transition="morph"
          data-⚓️-morph-from
        >
          {slot.text}
        </div>
      {/each}
    </div>
    <button class="example-btn" type="button" onclick={toastShow}>Trigger a notification</button>
  </div>

  <!-- 3. Segmented control -->
  <div class="example">
    <h3>Segmented control <span class="ios-tag">iOS Auto Layout</span></h3>
    <p>The sliding pill is anchored to the active segment and sized to match it — <code>data-⚓️-sync-width</code> plus a retargeted <code>data-⚓️-to</code>, not a transform hack.</p>
    <div class="segmented" data-⚓️-root>
      {#each segments as label, i}
        <button
          class="segment"
          type="button"
          data-⚓️-name={`--seg-${i}`}
          class:active={activeSegment === i}
          onclick={() => (activeSegment = i)}
        >
          {label}
        </button>
      {/each}
      <div
        class="segment-pill"
        data-⚓️-to={`--seg-${activeSegment}`}
        data-⚓️-align-top
        data-⚓️-align-leading
        data-⚓️-sync-width={`--seg-${activeSegment}`}
        data-⚓️-sync-height={`--seg-${activeSegment}`}
        data-⚓️-transition="morph"
      ></div>
    </div>
  </div>

  <!-- 4. Corner badge -->
  <div class="example">
    <h3>Corner badge <span class="ios-tag">iOS Auto Layout</span></h3>
    <p>The badge is anchored flush to the icon's top-trailing corner, not eyeballed with absolute pixel offsets.</p>
    <div class="badge-demo" data-⚓️-root>
      <button class="badge-icon" type="button" data-⚓️-name="--badge-icon" onclick={() => (badgeCount = badgeCount > 0 ? 0 : 3)}>
        🔔
      </button>
      {#if badgeCount > 0}
        <div class="badge-dot" data-⚓️-to="--badge-icon" data-⚓️-align-top data-⚓️-align-trailing data-⚓️-transition="morph" data-⚓️-morph-from>
          {badgeCount}
        </div>
      {/if}
    </div>
    <button class="example-btn" type="button" onclick={() => (badgeCount = badgeCount > 0 ? 0 : 3)}>
      {badgeCount > 0 ? "Clear" : "Simulate 3 unread"}
    </button>
  </div>

  <!-- 5. Coach-mark tour -->
  <div class="example example-wide">
    <h3>Coach-mark tour</h3>
    <p>One tooltip, re-anchored between three completely unrelated elements — the part flex/grid can't do at all without JS computing coordinates every frame.</p>
    <div class="tour-demo" data-⚓️-root>
      <div class="tour-toolbar">
        <span class="tour-icon" data-⚓️-name="--tour-search">🔍</span>
        <span class="tour-icon" data-⚓️-name="--tour-bell">🔔</span>
        <span class="tour-icon" data-⚓️-name="--tour-avatar">👤</span>
      </div>
      {#if tourOpen}
        <div
          class="tour-tooltip"
          bind:this={tourTooltipEl}
          data-⚓️-to={tourStops[tourStep].target}
          data-⚓️-below={tourSide === "below" ? "" : undefined}
          data-⚓️-above={tourSide === "above" ? "" : undefined}
          data-⚓️-align-x="center"
          data-⚓️-transition="morph"
          data-⚓️-morph-from
        >
          <p>{tourStops[tourStep].copy}</p>
          <button class="example-btn" type="button" onclick={tourNext}>
            {tourStep + 1 >= tourStops.length ? "Done" : "Next"}
          </button>
        </div>
      {/if}
    </div>
    <button class="example-btn" type="button" onclick={tourStart} disabled={tourOpen}>Start the tour</button>
  </div>
</div>

<style>
  .power-examples {
    display: grid;
    /* min(20rem, 100%), not a bare 20rem: a bare minmax floor can't
       shrink below itself even when the real container is narrower -
       confirmed live this overflowed 320px cards well past a 199px-wide
       main in sidenav mode on mobile (real nav rail eating into the
       width, not just a narrow viewport a media query could catch).
       min() makes the floor track whatever space is actually available
       instead of only ever reacting to viewport width. */
    grid-template-columns: repeat(auto-fit, minmax(min(20rem, 100%), 1fr));
    gap: var(--space-8);
    min-width: 0;
  }

  .example {
    border: 1px solid var(--line);
    border-radius: var(--radius);
    padding: var(--space-6);
    display: grid;
    gap: var(--space-3);
    align-content: start;
  }

  .example-wide {
    grid-column: 1 / -1;
  }

  .example h3 {
    font-size: 1.05rem;
    margin: 0;
    display: flex;
    align-items: center;
    gap: var(--space-2);
    flex-wrap: wrap;
  }

  .example p {
    font-size: 0.85rem;
    color: var(--ink-soft);
    margin: 0;
  }

  .ios-tag {
    font-size: 0.62rem;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    font-weight: 600;
    color: var(--accent);
    background: var(--accent-soft);
    padding: 2px 8px;
    border-radius: 999px;
  }

  .example-btn {
    justify-self: start;
    font: inherit;
    font-size: 0.85rem;
    padding: var(--space-2) var(--space-4);
    border-radius: 999px;
    border: 1px solid var(--ink);
    background: var(--ink);
    color: var(--paper);
    cursor: pointer;
  }

  .example-btn:disabled {
    opacity: 0.4;
    cursor: default;
  }

  /* 1. Chat */
  .chat-demo {
    position: relative;
  }

  .chat-window {
    height: 12rem;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding: var(--space-3);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: var(--paper-dim);
  }

  .chat-bubble {
    max-width: 80%;
    padding: var(--space-2) var(--space-3);
    border-radius: 999px;
    background: var(--paper);
    border: 1px solid var(--line);
    font-size: 0.85rem;
    align-self: flex-start;
  }

  .chat-bubble.me {
    align-self: flex-end;
    background: var(--ink);
    color: var(--paper);
    border-color: var(--ink);
  }

  .chat-typing {
    box-sizing: border-box;
    display: flex;
    gap: 4px;
    padding: var(--space-2) var(--space-3);
    border-radius: 999px;
    background: var(--paper);
    border: 1px solid var(--line);
    width: fit-content;
  }

  .chat-typing span {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: var(--ink-faint);
    animation: chat-bounce 1s infinite ease-in-out;
  }

  .chat-typing span:nth-child(2) {
    animation-delay: 0.15s;
  }

  .chat-typing span:nth-child(3) {
    animation-delay: 0.3s;
  }

  @keyframes chat-bounce {
    0%, 80%, 100% { transform: translateY(0); }
    40% { transform: translateY(-4px); }
  }

  @media (prefers-reduced-motion: reduce) {
    .chat-typing span {
      animation: none;
    }
  }

  /* 2. Toasts */
  .toast-demo {
    position: relative;
    height: 8rem;
    border: 1px dashed var(--line);
    border-radius: var(--radius);
    background: var(--paper-dim);
  }

  .toast-slots {
    position: absolute;
    inset-block-start: var(--space-3);
    inset-inline-end: var(--space-3);
    display: grid;
    gap: calc(2.25rem + var(--space-2));
  }

  .toast-slot {
    display: block;
    width: 1px;
    height: 1px;
  }

  .toast {
    margin: 0;
    border: none;
    padding: var(--space-2) var(--space-4);
    border-radius: 999px;
    background: var(--ink);
    color: var(--paper);
    font-size: 0.8rem;
    box-shadow: 0 8px 20px -8px rgb(0 0 0 / 0.3);
  }

  /* 3. Segmented control */
  .segmented {
    position: relative;
    display: inline-flex;
    gap: 2px;
    padding: 3px;
    border-radius: 999px;
    background: var(--paper-dim);
    border: 1px solid var(--line);
    width: fit-content;
  }

  .segment {
    position: relative;
    z-index: 1;
    font: inherit;
    font-size: 0.85rem;
    padding: var(--space-2) var(--space-5);
    border-radius: 999px;
    border: none;
    background: transparent;
    color: var(--ink-soft);
    cursor: pointer;
  }

  .segment.active {
    color: var(--paper);
  }

  .segment-pill {
    background: var(--ink);
    border-radius: 999px;
  }

  /* 4. Badge */
  .badge-demo {
    position: relative;
    width: fit-content;
  }

  .badge-icon {
    font: inherit;
    font-size: 1.6rem;
    width: 3.5rem;
    height: 3.5rem;
    display: grid;
    place-items: center;
    border-radius: 999px;
    border: 1px solid var(--line);
    background: var(--paper-dim);
    cursor: pointer;
  }

  .badge-dot {
    min-width: 1.1rem;
    height: 1.1rem;
    padding-inline: 3px;
    display: grid;
    place-items: center;
    border-radius: 999px;
    background: #dc2626;
    color: var(--paper);
    font-size: 0.62rem;
    font-weight: 700;
    translate: 30% -30%;
    border: 2px solid var(--paper);
  }

  /* 5. Coach-mark tour */
  .tour-demo {
    position: relative;
    min-height: 6rem;
    display: grid;
    place-items: center;
    border: 1px dashed var(--line);
    border-radius: var(--radius);
    background: var(--paper-dim);
  }

  .tour-toolbar {
    display: flex;
    gap: var(--space-8);
  }

  .tour-icon {
    font-size: 1.4rem;
    width: 3rem;
    height: 3rem;
    display: grid;
    place-items: center;
    border-radius: var(--radius);
    background: var(--paper);
    border: 1px solid var(--line);
  }

  .tour-tooltip {
    margin: 0;
    width: 12rem;
    padding: var(--space-3);
    border-radius: var(--radius);
    background: var(--ink);
    color: var(--paper);
    box-shadow: 0 12px 32px -12px rgb(0 0 0 / 0.4);
    box-sizing: border-box;
  }

  .tour-tooltip p {
    font-size: 0.8rem;
    margin: 0 0 var(--space-3);
    color: inherit;
  }

  .tour-tooltip .example-btn {
    background: var(--paper);
    color: var(--ink);
    border-color: var(--paper);
  }
</style>
