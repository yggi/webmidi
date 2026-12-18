<script lang="ts">
  /**
   * The 16 channels of an output in a row (docs/proposals/patchbay.md): each in its hue when something is routed to it
   * there, brighter while it sounds, numbered under.
   */
  import { CHANNELS, channelHue } from './channels';

  interface Props {
    /** The channels routed to this output. */
    used?: readonly number[];
    /** The channels sounding now. */
    lit?: ReadonlySet<number>;
    label?: string;
  }

  let { used = [], lit = new Set(), label = 'Channels in use' }: Props = $props();
</script>

<div class="wm-meter" role="img" aria-label="{label}: {used.length ? [...used].sort((a, b) => a - b).join(', ') : 'none'}">
  {#each CHANNELS as ch (ch)}
    <span class="cell" class:on={used.includes(ch)} class:lit={lit.has(ch)} style:--h={channelHue(ch)} data-channel={ch}></span>
  {/each}
  {#each CHANNELS as ch (ch)}<span class="num" aria-hidden="true">{ch}</span>{/each}
</div>

<style>
  /* palette: the same in every component (ui.svelte.test.ts); cell-ui's ui tokens, which a frontend maps (or takes
     the defaults of @yggi/cell-ui/ui/controls.css, imported once) */
  .wm-meter {
    --_text: var(--cell-ui-text);
    --_muted: var(--cell-ui-soft);
    --_faint: var(--cell-ui-faint);
    --_off: var(--cell-ui-line-strong);
    --_line: var(--cell-ui-line);
    --_panel: var(--cell-ui-panel);
    --_panel-2: var(--cell-ui-raise);
    --_accent: var(--cell-ui-accent);
    --_live: var(--cell-ui-ok);
    --_warn: var(--cell-ui-look);
  }
  /* end palette */
  .wm-meter {
    display: grid;
    grid-template-columns: repeat(16, minmax(0, 1fr));
    gap: 3px;
  }
  .cell {
    height: 16px;
    border-radius: 3px;
    background: var(--_panel-2);
  }
  .cell.on {
    background: oklch(0.7 0.13 var(--h));
  }
  .cell.lit {
    background: oklch(0.7 0.13 var(--h));
    filter: brightness(1.35);
  }
  .num {
    font: 500 10px var(--cell-ui-mono);
    text-align: center;
    color: var(--_faint);
  }
</style>
