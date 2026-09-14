<script>
  // Same 4 elements, 3 real spatial relationships — only the attributes on
  // cards 2-4 change between modes; card 1 always stays put as the anchor
  // reference. data-⚓️-transition="morph" is on every chained card so
  // switching modes tweens instead of snapping (no morph-from/starting-style
  // needed here — these cards are already visible, this is just borrowing
  // the same transition list AIM uses for entry).
  const modes = [
    { value: "row", label: "Row", attrs: () => ["data-⚓️-after", "data-⚓️-align-top"] },
    { value: "stack", label: "Stack", attrs: () => ["data-⚓️-below", "data-⚓️-align-leading"] },
    { value: "cascade", label: "Cascade", attrs: () => ["data-⚓️-after", "data-⚓️-below"] },
  ];

  let mode = $state("row");

  function chainedAttrs(index) {
    const m = modes.find((m) => m.value === mode);
    const attrs = {
      "data-⚓️-to": `--ls-${index - 1}`,
      "data-⚓️-transition": "morph",
    };
    for (const a of m.attrs()) attrs[a] = "";
    if (index < 4) attrs["data-⚓️-name"] = `--ls-${index}`;
    return attrs;
  }
</script>

<div class="layout-switcher">
  <fieldset class="mode-picker">
    <legend>Same 4 elements. One attribute change.</legend>
    {#each modes as m}
      <label>
        <input type="radio" name="ls-mode" value={m.value} bind:group={mode} />
        {m.label}
      </label>
    {/each}
  </fieldset>

  <div class="ls-stage" data-⚓️-root>
    <div class="ls-card" data-⚓️-name="--ls-1">1</div>
    <div class="ls-card" {...chainedAttrs(2)}>2</div>
    <div class="ls-card" {...chainedAttrs(3)}>3</div>
    <div class="ls-card" {...chainedAttrs(4)}>4</div>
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

  .ls-stage {
    min-height: 26rem;
    border: 1px dashed var(--line);
    border-radius: var(--radius);
    background: var(--paper-dim);
    padding: var(--space-6);
  }

  .ls-card {
    width: 5.5rem;
    height: 5.5rem;
    display: grid;
    place-items: center;
    background: var(--ink);
    color: var(--paper);
    font-weight: 600;
    font-size: 1.1rem;
    border-radius: var(--radius);
  }

  .ls-stage [data-⚓️-after] {
    margin-inline-start: var(--space-4);
  }

  .ls-stage [data-⚓️-below] {
    margin-block-start: var(--space-4);
  }

  /* Cascade combines both — needs both margins at once, which the two
     rules above already give it for free since they target the attribute,
     not the mode. */

  @media (max-width: 720px) {
    .ls-stage {
      min-height: 22rem;
    }

    .ls-card {
      width: 4.25rem;
      height: 4.25rem;
      font-size: 1rem;
    }
  }
</style>
