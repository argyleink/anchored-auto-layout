<script>
  // A miniature page: one nav + three content sections, same shape as this
  // site's own real macro layout (Layout.astro: header pinned top/full-
  // width, main below it, footer below main) — not an abstract demo. Each
  // mode re-anchors nav+sections into a completely different macro layout
  // using only real data-⚓️-* attributes; data-⚓️-transition="morph" on
  // every chained element means switching modes tweens the whole page
  // into its new shape instead of snapping.
  const modes = [
    {
      value: "topnav",
      label: "Topnav",
      navAttrs: () => ["data-⚓️-pin-top", "data-⚓️-pin-x"],
      // section 1: below nav, full width. sections 2/3: below the
      // previous section, full width. Exactly Layout.astro's own
      // header->main->footer chain.
      sectionAttrs: (i) => (i === 1 ? ["data-⚓️-below", "data-⚓️-pin-x"] : ["data-⚓️-below", "data-⚓️-pin-x"]),
    },
    {
      value: "sidenav",
      label: "Sidenav",
      navAttrs: () => ["data-⚓️-pin-leading", "data-⚓️-pin-y"],
      // section 1: after nav (to its right), top-aligned. sections 2/3:
      // below the previous section, leading-aligned to stay in that
      // same column instead of drifting under nav.
      sectionAttrs: (i) => (i === 1 ? ["data-⚓️-after", "data-⚓️-align-top"] : ["data-⚓️-below", "data-⚓️-align-leading"]),
    },
    {
      value: "columns",
      label: "Columns",
      navAttrs: () => ["data-⚓️-pin-top", "data-⚓️-pin-x"],
      // section 1: below nav, leading-aligned (first column). sections
      // 2/3: after the previous section, top-aligned — tweetdeck-style,
      // each section becomes its own column instead of a stacked row.
      sectionAttrs: (i) => (i === 1 ? ["data-⚓️-below", "data-⚓️-align-leading"] : ["data-⚓️-after", "data-⚓️-align-top"]),
    },
  ];

  let mode = $state("topnav");

  function currentMode() {
    return modes.find((m) => m.value === mode);
  }

  function navAttrs() {
    const attrs = {
      "data-⚓️-name": "--ls-nav",
      "data-⚓️-transition": "morph",
    };
    for (const a of currentMode().navAttrs()) attrs[a] = "";
    return attrs;
  }

  function sectionAttrs(i) {
    const anchor = i === 1 ? "--ls-nav" : `--ls-sec-${i - 1}`;
    const attrs = {
      "data-⚓️-to": anchor,
      "data-⚓️-transition": "morph",
    };
    for (const a of currentMode().sectionAttrs(i)) attrs[a] = "";
    if (i < 3) attrs["data-⚓️-name"] = `--ls-sec-${i}`;
    return attrs;
  }
</script>

<div class="layout-switcher">
  <fieldset class="mode-picker">
    <legend>Same nav + 3 sections. One attribute change per mode.</legend>
    {#each modes as m}
      <label>
        <input type="radio" name="ls-mode" value={m.value} bind:group={mode} />
        {m.label}
      </label>
    {/each}
  </fieldset>

  <div class="ls-stage" class:mode-sidenav={mode === "sidenav"} class:mode-columns={mode === "columns"} data-⚓️-root>
    <div class="ls-nav" {...navAttrs()}>nav</div>
    <div class="ls-section" {...sectionAttrs(1)}>Section A</div>
    <div class="ls-section" {...sectionAttrs(2)}>Section B</div>
    <div class="ls-section" {...sectionAttrs(3)}>Section C</div>
  </div>
</div>

<style>
  .layout-switcher {
    display: grid;
    gap: var(--space-8);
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

  /* The stage is a fixed-size "mini viewport" so nav/sections have real
     room to be pinned/stretched within, same as a real page's viewport
     gives Layout.astro's header/main/footer somewhere to pin against. */
  .ls-stage {
    position: relative;
    height: 26rem;
    border: 1px dashed var(--line);
    border-radius: var(--radius);
    background: var(--paper-dim);
    overflow: clip;
  }

  .ls-nav {
    display: grid;
    place-items: center;
    background: var(--ink);
    color: var(--paper);
    font-weight: 600;
    font-size: 0.8rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }

  .ls-section {
    display: grid;
    place-items: center;
    background: var(--paper);
    border: 1px solid var(--line);
    color: var(--ink-soft);
    font-weight: 500;
    font-size: 0.85rem;
    box-sizing: border-box;
  }

  /* Topnav (default): nav is a slim full-width bar, sections stack full-
     width below it — same shape as this site's own real header/main. */
  .ls-nav {
    height: 3rem;
  }

  .ls-section {
    height: 6rem;
    margin-block-start: var(--space-3);
  }

  /* Sidenav: nav becomes a full-height rail on the left; sections shrink
     to a column's worth of width and stack to its right. */
  .mode-sidenav .ls-nav {
    width: 6rem;
    height: 100%;
  }

  .mode-sidenav .ls-section {
    width: 14rem;
    height: 5.5rem;
    margin-inline-start: var(--space-4);
  }

  .mode-sidenav .ls-section[data-⚓️-below] {
    margin-inline-start: 0;
    margin-block-start: var(--space-3);
  }

  /* Columns (tweetdeck-style): nav stays a slim top bar, but each section
     becomes its own full-height column instead of a stacked row. */
  .mode-columns .ls-nav {
    height: 3rem;
  }

  .mode-columns .ls-section {
    width: 7rem;
    height: 19rem;
    margin-block-start: var(--space-3);
  }

  .mode-columns .ls-section[data-⚓️-after] {
    margin-block-start: 0;
    margin-inline-start: var(--space-3);
  }

  @media (max-width: 720px) {
    .ls-stage {
      height: 30rem;
    }

    .mode-sidenav .ls-section {
      width: 10rem;
    }

    .mode-columns .ls-section {
      width: 5.5rem;
      height: 16rem;
    }
  }
</style>
