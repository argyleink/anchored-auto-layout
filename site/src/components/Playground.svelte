<script>
  let position = $state("below");
  // The align axis has to be perpendicular to the position axis, or the two
  // attributes fight over the same inset property (e.g. "below" + "align-top"
  // both want inset-block-start). Tracked as two independent, always-valid
  // states (rather than one shared value reset by an effect) so panelAttrs
  // can never read a stale, colliding combination mid-render.
  let alignInline = $state("leading");
  let alignBlock = $state("top");
  let sizing = $state("none");
  // Defaults to "none", not "flip-all": with the default "below" position,
  // the trigger sits low enough on the page (below all the controls) that
  // it commonly overflows a normal-height viewport, which triggers the
  // documented flip+translate browser gap (SPEC.md) right out of the box —
  // a first-time visitor would see the panel snap to (0,0) before touching
  // anything, looking like the whole library is broken. "None" guarantees
  // the default state always demonstrates correct, working behavior.
  let tryFallback = $state("none");
  let visibility = $state("visible");
  let morph = $state(true);

  const positions = ["below", "above", "before", "after"];
  const blockPositions = new Set(["below", "above"]);
  let aligns = $derived(
    blockPositions.has(position) ? ["leading", "trailing"] : ["top", "bottom"]
  );
  let align = $derived(blockPositions.has(position) ? alignInline : alignBlock);

  const sizings = [
    { value: "none", label: "None" },
    { value: "width", label: "Sync width" },
    { value: "height", label: "Sync height" },
  ];
  const tryFallbacks = [
    { value: "none", label: "None" },
    { value: "flip-x", label: "flip-x" },
    { value: "flip-y", label: "flip-y" },
    { value: "flip-all", label: "flip-all" },
  ];
  const visibilities = [
    "always",
    "valid",
    "visible",
    "no-overflow",
    "valid-no-overflow",
    "visible-no-overflow",
    "all",
  ];

  let panelAttrs = $derived({
    "data-⚓️-to": "--playground-trigger",
    ["data-⚓️-" + position]: "",
    ["data-⚓️-align-" + align]: "",
    "data-⚓️-sync-width": sizing === "width" ? "" : undefined,
    "data-⚓️-sync-height": sizing === "height" ? "" : undefined,
    "data-⚓️-try": tryFallback === "none" ? undefined : tryFallback,
    "data-⚓️-visibility": visibility,
    "data-⚓️-transition": morph ? "morph" : undefined,
    "data-⚓️-morph-from": morph ? "" : undefined,
  });

  let snippet = $derived(
    Object.entries(panelAttrs)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => (v === "" ? k : `${k}="${v}"`))
      .join(" ")
  );
</script>

<div class="playground">
  <div class="controls">
    <fieldset>
      <legend>Outside edge</legend>
      {#each positions as p}
        <label>
          <input type="radio" name="position" value={p} bind:group={position} />
          {p}
        </label>
      {/each}
    </fieldset>

    <fieldset>
      <legend>Inside alignment</legend>
      {#each aligns as a}
        <label>
          <input
            type="radio"
            name="align"
            value={a}
            checked={align === a}
            onchange={() => {
              if (blockPositions.has(position)) alignInline = a;
              else alignBlock = a;
            }}
          />
          {a}
        </label>
      {/each}
    </fieldset>

    <fieldset>
      <legend>Sizing sync</legend>
      {#each sizings as s}
        <label>
          <input type="radio" name="sizing" value={s.value} bind:group={sizing} />
          {s.label}
        </label>
      {/each}
    </fieldset>

    <fieldset>
      <legend>Collision fallback</legend>
      {#each tryFallbacks as t}
        <label>
          <input type="radio" name="try" value={t.value} bind:group={tryFallback} />
          {t.label}
        </label>
      {/each}
    </fieldset>

    <fieldset>
      <legend>Visibility</legend>
      <select bind:value={visibility}>
        {#each visibilities as v}
          <option value={v}>{v}</option>
        {/each}
      </select>
    </fieldset>

    <fieldset>
      <legend>Entry morph (AIM)</legend>
      <label>
        <input type="checkbox" bind:checked={morph} />
        Morph in from trigger
      </label>
    </fieldset>
  </div>

  <div class="stage">
    <button
      class="trigger"
      type="button"
      data-⚓️-name="--playground-trigger"
      popovertarget="playground-panel"
    >
      Toggle panel
    </button>

    <!-- popover="manual", not "auto": an auto popover light-dismisses on any
         outside interaction, and every control here lives outside the panel
         by design — so changing a radio/checkbox while the panel was open
         closed it instantly, before the new attributes ever rendered. -->
    <div id="playground-panel" popover="manual" class="panel" {...panelAttrs}>
      <p>Anchored panel</p>
      <p class="hint">Reopen the panel after changing a control to see it re-render.</p>
    </div>
  </div>

  <pre class="snippet"><code>&lt;div {snippet}&gt;</code></pre>
</div>

<style>
  .playground {
    display: grid;
    gap: var(--space-8);
  }

  .controls {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
    gap: var(--space-6);
  }

  fieldset {
    border: 1px solid var(--line);
    border-radius: var(--radius);
    padding: var(--space-4);
  }

  legend {
    font-size: 0.72rem;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--ink-faint);
    padding-inline: var(--space-1);
  }

  label {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    font-size: 0.9rem;
    padding-block: var(--space-1);
  }

  select {
    width: 100%;
    padding: var(--space-2);
    border-radius: 6px;
    border: 1px solid var(--line);
    font: inherit;
  }

  .stage {
    position: relative;
    min-height: 20rem;
    border: 1px dashed var(--line);
    border-radius: var(--radius);
    display: grid;
    place-items: center;
    background: var(--paper-dim);
  }

  .trigger {
    font: inherit;
    padding: var(--space-3) var(--space-6);
    border-radius: 999px;
    border: 1px solid var(--ink);
    background: var(--ink);
    color: var(--paper);
    cursor: pointer;
  }

  .panel {
    margin: 0;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: var(--paper);
    box-shadow: 0 12px 32px -12px rgb(0 0 0 / 0.18);
    padding: var(--space-4) var(--space-6);
    width: 14rem;
  }

  .panel .hint {
    font-size: 0.78rem;
    color: var(--ink-faint);
    margin-top: var(--space-2);
  }

  .snippet {
    background: var(--ink);
    color: var(--paper);
    padding: var(--space-4);
    border-radius: var(--radius);
    overflow-x: auto;
    font-size: 0.8rem;
  }
</style>
