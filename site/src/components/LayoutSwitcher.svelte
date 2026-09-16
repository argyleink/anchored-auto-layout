<script>
  // This used to drive a self-contained miniature nav+3-section stage.
  // Adam's call: that's a toy, and undersells the point — this now
  // reaches out and re-anchors the REAL page's real header and real
  // <main> content, live. Same data-⚓️-* attributes, just applied to
  // document.querySelector("header")/("main") instead of a demo div.
  // JS only decides WHICH attributes are present on which elements
  // (identical to how a checkbox toggling classes works) - the CSS
  // anchor engine still computes every position, same as everywhere
  // else on this site.
  const modes = [
    { value: "topnav", label: "Topnav" },
    { value: "sidenav", label: "Sidenav" },
    { value: "columns", label: "Columns" },
  ];

  let mode = $state("topnav");

  function applyMode(m) {
    const header = document.querySelector("header.site-nav");
    const nav = header?.querySelector("nav");
    const main = document.querySelector("main");
    const sections = main ? [...main.children].filter((el) => el.tagName === "SECTION") : [];
    if (!header || !main) return;

    // Reset every attribute any mode might have touched, then apply only
    // this mode's set - simpler and more robust than diffing from
    // whatever the previous mode left behind.
    for (const attr of ["data-⚓️-pin-top", "data-⚓️-pin-x", "data-⚓️-pin-leading", "data-⚓️-pin-y"]) header.removeAttribute(attr);
    for (const attr of ["data-⚓️-pin-trailing", "data-⚓️-pin-y"]) nav?.removeAttribute(attr);
    for (const attr of ["data-⚓️-below", "data-⚓️-after", "data-⚓️-pin-x", "data-⚓️-pin-trailing", "data-⚓️-pin-y"]) main.removeAttribute(attr);
    header.setAttribute("data-⚓️-transition", "morph");
    main.setAttribute("data-⚓️-transition", "morph");
    for (const s of sections) {
      s.removeAttribute("data-⚓️-to");
      s.removeAttribute("data-⚓️-name");
      s.removeAttribute("data-⚓️-after");
      s.removeAttribute("data-⚓️-align-top");
      s.removeAttribute("data-⚓️-transition");
    }

    document.body.dataset.macroMode = m;

    if (m === "topnav") {
      header.setAttribute("data-⚓️-pin-top", "");
      header.setAttribute("data-⚓️-pin-x", "");
      nav?.setAttribute("data-⚓️-pin-trailing", "");
      nav?.setAttribute("data-⚓️-pin-y", "");
      main.setAttribute("data-⚓️-below", "");
      main.setAttribute("data-⚓️-pin-x", "");
    } else if (m === "sidenav") {
      header.setAttribute("data-⚓️-pin-leading", "");
      header.setAttribute("data-⚓️-pin-y", "");
      main.setAttribute("data-⚓️-after", "");
      main.setAttribute("data-⚓️-pin-trailing", "");
      main.setAttribute("data-⚓️-pin-y", "");
    } else if (m === "columns") {
      header.setAttribute("data-⚓️-pin-top", "");
      header.setAttribute("data-⚓️-pin-x", "");
      nav?.setAttribute("data-⚓️-pin-trailing", "");
      nav?.setAttribute("data-⚓️-pin-y", "");
      main.setAttribute("data-⚓️-below", "");
      main.setAttribute("data-⚓️-pin-x", "");
      sections.forEach((s, i) => {
        // NOT data-⚓️-transition="morph" here, on purpose: sections have
        // zero data-⚓️-* attributes at all outside columns mode (normal
        // document flow, position:static), so entering/leaving columns
        // mode always crosses the static<->absolute boundary. Confirmed
        // live: a CSS transition can't interpolate across that boundary
        // at all, and trying to produced a genuinely broken intermediate
        // frame wide enough to force a real horizontal scrollbar for the
        // whole page mid-transition. header/main don't have this problem
        // (they stay data-⚓️-to-anchored, hence position:absolute, in
        // every mode) - their morph transition is verified clean.
        if (i === 0) {
          s.setAttribute("data-⚓️-name", "--macro-col-0");
        } else {
          s.setAttribute("data-⚓️-to", `--macro-col-${i - 1}`);
          s.setAttribute("data-⚓️-after", "");
          s.setAttribute("data-⚓️-align-top", "");
          if (i < sections.length - 1) s.setAttribute("data-⚓️-name", `--macro-col-${i}`);
        }
      });
    }
  }

  $effect(() => {
    applyMode(mode);
    // Revert to the real, permanent topnav layout if this component ever
    // unmounts - it's manipulating elements it doesn't own, so it
    // shouldn't leave them in a temporary demo state.
    return () => applyMode("topnav");
  });
</script>

<div class="layout-switcher">
  <fieldset class="mode-picker">
    <legend>This controls the real page above — not a demo box</legend>
    {#each modes as m}
      <label>
        <input type="radio" name="ls-mode" value={m.value} bind:group={mode} />
        {m.label}
      </label>
    {/each}
  </fieldset>
  <p class="mode-note">
    Scroll up to see the real nav and real page content re-anchor. Columns
    mode turns every section on this page into its own independently
    scrollable column.
  </p>
</div>

<style>
  .layout-switcher {
    display: grid;
    gap: var(--space-4);
  }

  .mode-picker {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-6);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    padding: var(--space-4) var(--space-6);
    width: fit-content;
  }

  .mode-picker legend {
    font-size: 0.72rem;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--ink-faint);
    padding-inline: var(--space-1);
  }

  .mode-picker label {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    font-size: 0.9rem;
    cursor: pointer;
  }

  .mode-note {
    font-size: 0.82rem;
    color: var(--ink-faint);
    max-width: 32rem;
  }
</style>
