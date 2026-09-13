<script>
  // Each axis (block/inline) gets ONE mutually-exclusive control, matching
  // how the CSS actually works — every option below maps to a single real
  // inset/alignment attribute on that axis, so there's no same-axis
  // collision to guard against by construction (unlike position/align being
  // split into two separate fieldsets, which needed its own reconciliation
  // logic before).
  const blockAxisOptions = [
    { value: "none", label: "None" },
    { value: "below", label: "below (outside)", attr: "data-⚓️-below" },
    { value: "above", label: "above (outside)", attr: "data-⚓️-above" },
    { value: "align-top", label: "align-top (inside)", attr: "data-⚓️-align-top" },
    { value: "align-bottom", label: "align-bottom (inside)", attr: "data-⚓️-align-bottom" },
    { value: "stretch-y", label: "stretch-y", attr: "data-⚓️-stretch-y" },
    { value: "center-y", label: "align-y=center", attr: "data-⚓️-align-y", attrValue: "center" },
  ];

  const inlineAxisOptions = [
    { value: "none", label: "None" },
    { value: "after", label: "after (outside)", attr: "data-⚓️-after" },
    { value: "before", label: "before (outside)", attr: "data-⚓️-before" },
    { value: "align-leading", label: "align-leading (inside)", attr: "data-⚓️-align-leading" },
    { value: "align-trailing", label: "align-trailing (inside)", attr: "data-⚓️-align-trailing" },
    { value: "stretch-x", label: "stretch-x", attr: "data-⚓️-stretch-x" },
    { value: "center-x", label: "align-x=center", attr: "data-⚓️-align-x", attrValue: "center" },
  ];

  const alignSelfOptions = [
    { value: "none", label: "None" },
    { value: "center", label: "center" },
    { value: "start", label: "start" },
    { value: "end", label: "end" },
  ];

  const tryFallbacks = [
    { value: "none", label: "None" },
    { value: "flip-x", label: "flip-x" },
    { value: "flip-y", label: "flip-y" },
    { value: "flip-all", label: "flip-all" },
  ];

  const tryOrders = [
    { value: "none", label: "None" },
    { value: "most-x", label: "most-x" },
    { value: "most-y", label: "most-y" },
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

  let blockAxis = $state("below");
  let inlineAxis = $state("align-leading");
  // align-self (margin-based) only means anything paired with stretch-x —
  // it's the "content alignment within the stretched span" knob from
  // SPEC.md's Position Area & Alignment section.
  let alignSelf = $state("none");
  let syncWidth = $state(false);
  let syncWidthMult = $state(1);
  let syncWidthOffset = $state(0);
  let syncHeight = $state(false);
  let syncHeightMult = $state(1);
  let syncHeightOffset = $state(0);
  let centerAll = $state(false);
  // Defaults to "none", not "flip-all": with a "below" default, the trigger
  // sits low enough on the page that it commonly overflows a normal-height
  // viewport, which triggers the documented flip+translate browser gap
  // (SPEC.md) right out of the box — a first-time visitor would see the
  // panel snap to (0,0) before touching anything. "None" guarantees the
  // default state always demonstrates correct, working behavior.
  let tryFallback = $state("none");
  let tryOrder = $state("none");
  let visibility = $state("visible");
  let morph = $state(true);

  function findOption(options, value) {
    return options.find((o) => o.value === value);
  }

  let panelAttrs = $derived.by(() => {
    const block = findOption(blockAxisOptions, blockAxis);
    const inline = findOption(inlineAxisOptions, inlineAxis);
    const attrs = {
      "data-⚓️-to": "--playground-trigger",
      "data-⚓️-visibility": visibility,
      "data-⚓️-transition": morph ? "morph" : undefined,
      "data-⚓️-morph-from": morph ? "" : undefined,
      "data-⚓️-sync-width": syncWidth ? "" : undefined,
      "data-⚓️-sync-height": syncHeight ? "" : undefined,
      "data-⚓️-try": tryFallback === "none" ? undefined : tryFallback,
      "data-⚓️-try-order": tryOrder === "none" ? undefined : tryOrder,
      "data-⚓️-center-all": centerAll ? "" : undefined,
    };
    if (block?.attr) attrs[block.attr] = block.attrValue ?? "";
    if (inline?.attr) attrs[inline.attr] = inline.attrValue ?? "";
    if (inlineAxis === "stretch-x" && alignSelf !== "none") {
      attrs["data-⚓️-align-self"] = alignSelf;
    }
    return attrs;
  });

  let panelStyle = $derived(
    `--⚓️-mult-x:${syncWidthMult};--⚓️-offset-x:${syncWidthOffset}px;` +
      `--⚓️-mult-y:${syncHeightMult};--⚓️-offset-y:${syncHeightOffset}px;`
  );

  // Tokenized (not a plain string) so the markup can syntax-highlight it —
  // one {type, text} per token, rendered as <span class="tok-{type}">.
  let snippetLines = $derived.by(() => {
    const lines = [{ tokens: [{ t: "punct", v: "<div" }] }];
    for (const [key, value] of Object.entries(panelAttrs)) {
      if (value === undefined) continue;
      const tokens = [{ t: "attr", v: key }];
      if (value !== "") {
        tokens.push({ t: "punct", v: "=" }, { t: "string", v: `"${value}"` });
      }
      lines.push({ tokens, indent: true });
    }
    lines.push({ tokens: [{ t: "punct", v: ">" }] });
    return lines;
  });

  // popover="auto" light-dismisses on ANY outside interaction — including
  // our own controls, which live outside the panel by design, so it used
  // to close the instant you changed a radio/checkbox. The obvious fix
  // (intercept the browser's own light-dismiss via the cancelable
  // beforetoggle event) doesn't actually work: confirmed live that a
  // light-dismiss-triggered "open"->"closed" beforetoggle has
  // cancelable === false in this browser, so preventDefault() on it is a
  // silent no-op. So this is popover="manual" (no native light-dismiss at
  // all) plus a real, explicit backdrop-click handler: hide the panel only
  // if the click landed outside the panel, the controls, AND the trigger.
  let panelEl;
  let controlsEl;
  let triggerEl;

  function handleDocumentPointerDown(e) {
    if (!panelEl?.matches(":popover-open")) return;
    const target = e.target;
    if (panelEl.contains(target) || controlsEl?.contains(target) || triggerEl?.contains(target)) {
      return;
    }
    panelEl.hidePopover();
  }
</script>

<svelte:document onpointerdown={handleDocumentPointerDown} />

<div class="playground">
  <div class="controls" bind:this={controlsEl}>
    <fieldset>
      <legend>Block axis</legend>
      {#each blockAxisOptions as o}
        <label>
          <input type="radio" name="block-axis" value={o.value} bind:group={blockAxis} />
          {o.label}
        </label>
      {/each}
    </fieldset>

    <fieldset>
      <legend>Inline axis</legend>
      {#each inlineAxisOptions as o}
        <label>
          <input type="radio" name="inline-axis" value={o.value} bind:group={inlineAxis} />
          {o.label}
        </label>
      {/each}
    </fieldset>

    {#if inlineAxis === "stretch-x"}
      <fieldset>
        <legend>Align-self (within stretch-x)</legend>
        {#each alignSelfOptions as o}
          <label>
            <input type="radio" name="align-self" value={o.value} bind:group={alignSelf} />
            {o.label}
          </label>
        {/each}
      </fieldset>
    {/if}

    <fieldset>
      <legend>Sizing sync</legend>
      <label>
        <input type="checkbox" bind:checked={syncWidth} />
        Sync width
      </label>
      {#if syncWidth}
        <div class="sub-controls">
          <label class="numeric">
            mult-x
            <input type="number" step="0.1" bind:value={syncWidthMult} />
          </label>
          <label class="numeric">
            offset-x (px)
            <input type="number" step="4" bind:value={syncWidthOffset} />
          </label>
        </div>
      {/if}
      <label>
        <input type="checkbox" bind:checked={syncHeight} />
        Sync height
      </label>
      {#if syncHeight}
        <div class="sub-controls">
          <label class="numeric">
            mult-y
            <input type="number" step="0.1" bind:value={syncHeightMult} />
          </label>
          <label class="numeric">
            offset-y (px)
            <input type="number" step="4" bind:value={syncHeightOffset} />
          </label>
        </div>
      {/if}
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
      <legend>Try-order</legend>
      {#each tryOrders as t}
        <label>
          <input type="radio" name="try-order" value={t.value} bind:group={tryOrder} />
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
      <legend>Center-all (overrides both axes)</legend>
      <label>
        <input type="checkbox" bind:checked={centerAll} />
        data-⚓️-center-all
      </label>
    </fieldset>

    <fieldset>
      <legend>Entry morph (AIM)</legend>
      <label>
        <input type="checkbox" bind:checked={morph} />
        Morph in from trigger
      </label>
    </fieldset>
  </div>

  <p class="scope-note">
    Parent pins (<code>data-⚓️-pin-*</code>) and anchor scoping
    (<code>data-⚓️-scope-name</code>) aren't in this playground — they're a
    different relationship (parent-relative, not anchor-relative) and are
    already covered live in <code>tests/02-parent-pins.html</code> and
    <code>tests/03-anchor-scoping.html</code>.
  </p>

  <div class="stage">
    <button
      class="trigger"
      type="button"
      data-⚓️-name="--playground-trigger"
      popovertarget="playground-panel"
      bind:this={triggerEl}
    >
      Toggle panel
    </button>

    <div
      id="playground-panel"
      popover="manual"
      class="panel"
      style={panelStyle}
      bind:this={panelEl}
      {...panelAttrs}
    >
      <div class="panel-inner">
        <p>Anchored panel</p>
        <p class="hint">Changing a control re-renders this live. Click the backdrop to close.</p>
      </div>
    </div>
  </div>

  <pre class="snippet"><code>{#each snippetLines as line, i}{#if line.indent}  {/if}{#each line.tokens as tok}<span class="tok-{tok.t}">{tok.v}</span>{/each}{#if i < snippetLines.length - 1}
{/if}{/each}</code></pre>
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

  .sub-controls {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    padding-inline-start: var(--space-6);
    margin-bottom: var(--space-2);
  }

  label.numeric {
    display: flex;
    justify-content: space-between;
    font-size: 0.8rem;
    color: var(--ink-soft);
  }

  label.numeric input {
    width: 4.5rem;
    font: inherit;
    border: 1px solid var(--line);
    border-radius: 4px;
    padding: 0.15rem 0.4rem;
  }

  select {
    width: 100%;
    padding: var(--space-2);
    border-radius: 6px;
    border: 1px solid var(--line);
    font: inherit;
  }

  .scope-note {
    font-size: 0.82rem;
    color: var(--ink-faint);
    max-width: 42rem;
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
    /* min/max-width, not width: an explicit width would silently win over
       stretch-x/sync-width's computed width (the same over-constrained
       trade-off SPEC.md documents for the library itself) — min/max just
       clamp whatever width the active attributes actually compute. Kept
       deliberately narrow (the trigger button is ~140px) so the min-width
       floor doesn't itself mask a real stretch-x/sync-width result. */
    min-width: 5rem;
    max-width: 20rem;
    box-sizing: border-box;
  }

  /* The AIM morph animates width/height from the anchor's collapsed size up
     to the panel's real size. Without this, the paragraph text (which can't
     itself compress) just overflows the shrinking box every frame — visible,
     unclipped overflow that made the page's scrollable area flicker/resize
     during the transition. width/height: 100% (not auto) keeps this wrapper
     locked to the panel's CURRENT animating size every frame, and
     overflow: clip masks anything that doesn't fit yet — a reveal, not a
     squish-then-pop-in. */
  .panel-inner {
    width: 100%;
    height: 100%;
    overflow: clip;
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
    line-height: 1.6;
    white-space: pre;
  }

  /* global.css styles bare <code> as an inline "chip" (background, border,
     padding, radius) for prose. This <code> wraps multi-line content, and
     an inline element's background/border render per line-fragment when it
     wraps — without this reset, every attribute line got its own pale
     rounded chip behind it instead of one clean block. */
  .snippet code {
    background: none;
    border: none;
    padding: 0;
    border-radius: 0;
    font-size: inherit;
  }

  /* Minimal hand-rolled highlighting tuned to this exact snippet's grammar
     (tag punctuation / data-⚓️-* attribute names / quoted values) — not a
     generic highlighter dependency, since nothing else on the site needs
     one and a generic tokenizer wouldn't know to treat data-⚓️-* as a unit. */
  .tok-punct {
    color: var(--ink-faint);
  }

  .tok-attr {
    color: #7dd3fc;
  }

  .tok-string {
    color: #fbbf7a;
  }
</style>
