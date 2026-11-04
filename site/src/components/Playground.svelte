<script>
  // Each axis (block/inline) gets ONE mutually-exclusive control, matching
  // how the CSS actually works — every option below maps to a single real
  // inset/alignment attribute on that axis, so there's no same-axis
  // collision to guard against by construction (unlike position/align being
  // split into two separate fieldsets, which needed its own reconciliation
  // logic before).
  const blockAxisOptions = [
    { value: "none", label: "None", kind: "none" },
    { value: "below", kind: "outEnd", label: "below (outside)", attr: "data-⚓️-below" },
    { value: "above", kind: "outStart", label: "above (outside)", attr: "data-⚓️-above" },
    { value: "align-top", kind: "inStart", label: "align-top (inside)", attr: "data-⚓️-align-top" },
    { value: "align-bottom", kind: "inEnd", label: "align-bottom (inside)", attr: "data-⚓️-align-bottom" },
    { value: "stretch-y", kind: "stretch", label: "stretch-y", attr: "data-⚓️-stretch-y" },
    { value: "center-y", kind: "center", label: "align-y=center", attr: "data-⚓️-align-y", attrValue: "center" },
  ];

  const inlineAxisOptions = [
    { value: "none", label: "None", kind: "none" },
    { value: "after", kind: "outEnd", label: "after (outside)", attr: "data-⚓️-after" },
    { value: "before", kind: "outStart", label: "before (outside)", attr: "data-⚓️-before" },
    { value: "align-leading", kind: "inStart", label: "align-leading (inside)", attr: "data-⚓️-align-leading" },
    { value: "align-trailing", kind: "inEnd", label: "align-trailing (inside)", attr: "data-⚓️-align-trailing" },
    { value: "stretch-x", kind: "stretch", label: "stretch-x", attr: "data-⚓️-stretch-x" },
    { value: "center-x", kind: "center", label: "align-x=center", attr: "data-⚓️-align-x", attrValue: "center" },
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

  // tween is off with a try fallback or align-self (see panelAttrs).
  let tween = $derived(tryFallback === "none" && !(inlineAxis === "stretch-x" && alignSelf !== "none"));

  // What each kind of option sets on its axis, mirroring the library CSS:
  // s/e = the anchor() edge on the start/end inset (absent = auto),
  // t = translate as a fraction of own size, z = size from anchor-size().
  // Without tween the end edges use the end inset and center is
  // anchor-center (no inset at all); with tween everything is on the start
  // inset. Center-all overrides both axes, so it's handled separately.
  const geometry = {
    plain: {
      none: {}, outEnd: { s: "end" }, outStart: { e: "start" }, inStart: { s: "start" },
      inEnd: { e: "end" }, stretch: { s: "start", e: "end" }, center: {},
    },
    tween: {
      none: {}, outEnd: { s: "end" }, outStart: { s: "start", t: -1 }, inStart: { s: "start" },
      inEnd: { s: "end", t: -1 }, stretch: { s: "start", z: true }, center: { s: "center", t: -0.5 },
    },
  };

  // A change tweens only if some inset goes between two real anchor()
  // values, or the translate or size changes. An inset to or from `auto`
  // can't interpolate, so that change snaps.
  function snaps(from, to) {
    if (from === to || centerAll) return false;
    const g = geometry[tween ? "tween" : "plain"];
    const a = g[from], b = g[to];
    const moves = (k) => a[k] && b[k] && a[k] !== b[k];
    return !(moves("s") || moves("e") || (a.t ?? 0) !== (b.t ?? 0) || !!a.z !== !!b.z);
  }

  function snapReason(from, to) {
    if (from === "none" || to === "none") return "None sets no anchor inset, so there is nothing to tween from or to.";
    if (!tween) return "data-⚓️-tween is off (it can't combine with data-⚓️-try or align-self), so this swaps an inset to or from auto, which can't interpolate.";
    return "This swaps an inset to or from auto, which can't interpolate.";
  }

  function findOption(options, value) {
    return options.find((o) => o.value === value);
  }

  let panelAttrs = $derived.by(() => {
    const block = findOption(blockAxisOptions, blockAxis);
    const inline = findOption(inlineAxisOptions, inlineAxis);
    const attrs = {
      "data-⚓️-to": "--playground-trigger",
      "data-⚓️-visibility": visibility,
      // Always on, so every control change animates, not just the entry.
      "data-⚓️-transition": "morph",
      "data-⚓️-morph-from": morph ? "" : undefined,
      "data-⚓️-sync-width": syncWidth ? "" : undefined,
      "data-⚓️-sync-height": syncHeight ? "" : undefined,
      "data-⚓️-try": tryFallback === "none" ? undefined : tryFallback,
      "data-⚓️-try-order": tryOrder === "none" ? undefined : tryOrder,
      "data-⚓️-center-all": centerAll ? "" : undefined,
      // Puts every edge, stretch and center on the start inset so swapping
      // between them tweens instead of snapping. SPEC.md: don't combine with
      // data-⚓️-try (or align-self's auto margins), so it steps aside then.
      "data-⚓️-tween": tween ? "" : undefined,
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

  // Below 720px (the site's standing mobile breakpoint) the two-column
  // layout can't fit, so the controls move into a real popover — a bottom
  // sheet, opened by a floating trigger. [popover] is display:none until
  // shown, so it can't just be the same always-visible right column with a
  // media query: the popover attribute itself has to come and go with the
  // breakpoint, or it'd force the desktop column to render as a closed
  // (invisible) sheet too.
  let isMobile = $state(false);

  $effect(() => {
    const mq = matchMedia("(max-width: 720px)");
    const sync = () => {
      // hide first, while the OLD mode's semantics (and hide behavior)
      // still apply, so a mobile-open sheet doesn't get stranded in the
      // top layer the instant it stops being a popover.
      if (controlsEl?.matches?.(":popover-open")) controlsEl.hidePopover();
      isMobile = mq.matches;
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  });

  // The library gives every [data-⚓️-to] target `container-type: anchored`
  // (see anchored-auto-layout.css section 1) so its own descendants can
  // container-query against its fallback state — but that also makes it a
  // containing block for position:fixed, same as any other non-normal
  // container-type value. <main> is itself a target (data-⚓️-to="--header"),
  // so a plain position:fixed button anywhere in a page's content is
  // contained within <main>'s own box, not the true viewport. Confirmed
  // live: the "Controls" FAB rendered ~180px below the visible viewport on
  // a 800px-tall screen, exactly matching <main>'s own (shorter) rendered
  // height. Portaling it to a real body-level sibling of <main> is the
  // fix — same technique any modal/tooltip library uses to escape a
  // parent's stacking/containment context, just needed here for a
  // structural CSS reason instead of a z-index one.
  let controlsTriggerEl;
  $effect(() => {
    if (!controlsTriggerEl) return;
    document.body.appendChild(controlsTriggerEl);
    return () => controlsTriggerEl.remove();
  });
</script>

<svelte:document onpointerdown={handleDocumentPointerDown} />

<div class="playground">
  <div
    id="playground-controls-sheet"
    class="controls"
    class:sheet={isMobile}
    bind:this={controlsEl}
    popover={isMobile ? "manual" : undefined}
  >
    <fieldset>
      <legend>Block axis</legend>
      <p class="snap-note">Options tagged <span class="snap">snaps</span> jump instead of tweening from the current choice. Hover a tag for why.</p>
      {#each blockAxisOptions as o}
        {@const from = findOption(blockAxisOptions, blockAxis).kind}
        <label>
          <input type="radio" name="block-axis" value={o.value} bind:group={blockAxis} />
          {o.label}
          {#if snaps(from, o.kind)}<span class="snap" title={snapReason(from, o.kind)}>snaps</span>{/if}
        </label>
      {/each}
    </fieldset>

    <fieldset>
      <legend>Inline axis</legend>
      {#each inlineAxisOptions as o}
        {@const from = findOption(inlineAxisOptions, inlineAxis).kind}
        <label>
          <input type="radio" name="inline-axis" value={o.value} bind:group={inlineAxis} />
          {o.label}
          {#if snaps(from, o.kind)}<span class="snap" title={snapReason(from, o.kind)}>snaps</span>{/if}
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

  <button
    class="controls-trigger"
    type="button"
    popovertarget="playground-controls-sheet"
    bind:this={controlsTriggerEl}
  >
    Controls
  </button>

  <div class="demo-column">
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
        <p class="hint">Change a control; it re-renders live. Click outside to close.</p>
      </div>
    </div>
  </div>

    <figure class="code snippet-fig">
    <button type="button" class="copy" data-copy data-xray-skip>Copy</button>
    <pre class="snippet"><code>{#each snippetLines as line, i}{#if line.indent}  {/if}{#each line.tokens as tok}<span class="tok-{tok.t}">{tok.v}</span>{/each}{#if i < snippetLines.length - 1}
{/if}{/each}</code></pre>
    </figure>
  </div>
</div>

<style>
  /* Desktop: demo column (stage + snippet) on the left, sticky so it stays
     in view the whole time the controls column scrolls past on the right —
     the point being you should never have to scroll back up to see the
     effect of a control you just changed. Below 720px there's no room for
     two columns, and .controls itself switches to a real [popover] bottom
     sheet (see the JS above) instead — that's a display:contents column
     here rather than display:none, since a hidden popover still needs to
     be *reachable* in the layout for its own positioning to work when open. */
  .playground {
    display: grid;
    gap: var(--space-8);
    grid-template-columns: 1fr;
  }

  @media (min-width: 721px) {
    .playground {
      grid-template-columns: minmax(0, 1fr) 20rem;
      align-items: start;
    }

    .controls-trigger {
      display: none;
    }

    /* Desktop: the whole column (stage + snippet) sticks together as one
       unit — there's room for both to stay in view at once. */
    .demo-column {
      position: sticky;
      top: var(--space-6);
    }

    .stage {
      position: static;
    }
  }

  .demo-column {
    display: grid;
    gap: var(--space-6);
    /* .controls comes first in DOM (sensible reading/tab order: configure,
       then see the result), but visually needs to land in the *first*
       (wide) grid track, not the 20rem one .controls is sized for —
       confirmed live without this, auto-placement filled tracks in DOM
       order and handed the wide track to .controls instead, squeezing the
       whole demo into 20rem. order re-sequences placement without
       touching DOM/reading order. */
    order: 1;
  }

  /* Mobile (below 721px, the default here): only the demo itself stays
     pinned, not the snippet underneath it — bundling both into one sticky
     unit on a short viewport would starve the snippet of any way to
     scroll into view at all once the demo alone fills the screen. The
     snippet is left in normal flow instead: reachable by scrolling past
     the pinned demo, exactly as asked for. */
  .stage {
    position: sticky;
    top: var(--space-6);
  }

  .controls {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
    gap: var(--space-6);
    align-content: start;
    order: 2;
    /* a grid item's default min-width is auto (its content's min-content
       size, not 0), which can let the auto-fit/minmax columns size
       against intrinsic content width instead of staying clamped to the
       20rem track — belt-and-suspenders alongside the `order` fix above. */
    min-width: 0;
  }

  /* Mobile bottom sheet. A real [popover], so it gets light-dismiss-free
     top-layer stacking and its own ::backdrop for free — just repositioned
     from "wherever it'd fall in flow" (irrelevant, [popover] resets that)
     to a fixed panel pinned to the bottom edge, sized to the safe area. */
  /* [popover] is display:none-unless-shown by default, but that default is
     just a plain UA-stylesheet rule — author CSS beats it, and .controls'
     own unconditional `display: grid` above (needed for the desktop
     column, which isn't a popover at all) was overriding it, so the sheet
     stayed visible even closed. Confirmed live. Re-declaring display:none
     here and only lifting it on :popover-open restores the real
     open/closed behavior for the mobile variant specifically. */
  .controls.sheet {
    display: none;
    position: fixed;
    inset: auto 0 0 0;
    margin: 0;
    max-height: min(80vh, 32rem);
    overflow-y: auto;
    grid-template-columns: 1fr;
    border: 1px solid var(--line);
    border-bottom: none;
    border-radius: var(--radius) var(--radius) 0 0;
    background: var(--paper);
    box-shadow: 0 -12px 32px -12px rgb(0 0 0 / 0.24);
    padding: var(--space-6) var(--space-6) calc(var(--space-6) + env(safe-area-inset-bottom, 0px));
  }

  .controls.sheet:popover-open {
    display: grid;
  }

  .controls.sheet::backdrop {
    background: rgb(0 0 0 / 0.32);
  }

  .controls-trigger {
    position: fixed;
    inset-block-end: var(--space-6);
    inset-inline-end: var(--space-6);
    z-index: 5;
    font: inherit;
    padding: var(--space-3) var(--space-6);
    border-radius: 0;
    font-family: var(--mono);
    font-size: 0.78rem;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    border: 1px solid var(--ink);
    background: var(--ink);
    color: var(--paper);
    cursor: pointer;
    /* The paper ring keeps it a button when it floats over the dark code block
       (ink on a dark snippet otherwise melts into it in light mode). */
    box-shadow: 0 0 0 2px var(--paper), 0 12px 32px -12px rgb(0 0 0 / 0.32);
  }

  fieldset {
    border: 1px solid var(--line);
    border-radius: var(--radius);
    padding: var(--space-4);
  }

  legend {
    font-family: var(--mono);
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

  /* Known snaps: an option that can't tween from the current choice. */
  .snap {
    margin-inline-start: auto;
    font-family: var(--mono);
    font-size: 0.66rem;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--ink-faint);
    border: 1px dashed currentColor;
    padding: 0 0.3rem;
    cursor: help;
  }

  .snap-note {
    font-size: 0.75rem;
    line-height: 1.4;
    color: var(--ink-faint);
    margin-block-end: var(--space-2);
  }

  .snap-note .snap {
    cursor: auto;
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

  /* position (sticky on mobile, overridden to static on desktop where the
     whole .demo-column sticks instead) is set earlier alongside the rest
     of the breakpoint logic - kept there rather than duplicated here. */
  .stage {
    min-height: 20rem;
    border: 1px solid var(--rule);
    background-image: radial-gradient(var(--rule) 1px, transparent 1px) !important;
    background-size: 12px 12px;
    border-radius: var(--radius);
    display: grid;
    place-items: center;
    background: var(--paper-dim);
  }

  .trigger {
    font: inherit;
    padding: var(--space-3) var(--space-6);
    border-radius: 0;
    font-family: var(--mono);
    font-size: 0.78rem;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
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
    border-color: var(--ink);
    box-shadow: 6px 6px 0 color-mix(in oklab, var(--ink) 12%, transparent);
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

  .snippet-fig { margin: 0; }
  .snippet {
    margin: 0;
    background: #070b16;
    color: #d5dae6;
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
    color: #7b8494;
  }

  .tok-attr {
    color: #ffffff;
    font-weight: 700;
  }

  .tok-string {
    color: #c3cad8;
    font-style: italic;
  }
</style>
