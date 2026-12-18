<script lang="ts">
  /**
   * The connection, in a strip (docs/proposals/patchbay.md, `MidiStatus`): a light, what Web MIDI said, and the actions
   * that fit it: Connect before, Refresh ports and All notes off after. A setup missing devices turns the light amber
   * and says how many. Presentational: the frontend owns the connection and passes what it says.
   */
  interface Props {
    /** What the connection says now (core's `portsMessage`, or why it couldn't connect). */
    message: string;
    connected: boolean;
    /** Asking for access: Connect waits. */
    connecting?: boolean;
    /** How many devices of the setup in use aren't plugged in. */
    missing?: number;
    onconnect: () => void;
    onrefresh?: () => void;
    /** All notes off, every output: for hardware left sounding. */
    onpanic?: () => void;
    /** Whether there is anything to silence. */
    canPanic?: boolean;
    /** The connect button's name, before ("Connect MIDI", say) and while asking (yggi/webmidi#31). */
    connectLabel?: string;
    connectingLabel?: string;
  }

  let {
    message,
    connected,
    connecting = false,
    missing = 0,
    onconnect,
    onrefresh,
    onpanic,
    canPanic = true,
    connectLabel = 'Connect',
    connectingLabel = 'Connecting…',
  }: Props = $props();
</script>

<div class="wm-status">
  <span class="led" class:on={connected && !missing} class:warn={connected && missing > 0} aria-hidden="true"></span>
  <p role="status">
    {message}{#if connected && missing > 0}<span class="missing">{' · '}{missing} of this setup’s devices {missing === 1 ? 'isn’t' : 'aren’t'} plugged in</span>{/if}
  </p>
  <div class="actions">
    {#if !connected}
      <button type="button" onclick={onconnect} disabled={connecting}>{connecting ? connectingLabel : connectLabel}</button>
    {:else}
      {#if onrefresh}<button type="button" onclick={onrefresh}>Refresh ports</button>{/if}
      {#if onpanic}<button type="button" onclick={onpanic} disabled={!canPanic}>All notes off</button>{/if}
    {/if}
  </div>
</div>

<style>
  /* palette: the same in every component (ui.svelte.test.ts); cell-ui's ui tokens, which a frontend maps (or takes
     the defaults of @yggi/cell-ui/ui/controls.css, imported once) */
  .wm-status {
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
  .wm-status {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 14px;
    font: 14px/1.4 var(--cell-ui-sans);
    color: var(--_muted);
  }
  p {
    flex: 1 1 220px;
    min-width: 0;
    margin: 0;
  }
  .missing {
    color: var(--_warn);
  }
  .led {
    flex: none;
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: var(--_off);
  }
  .led.on {
    background: var(--_live);
  }
  .led.warn {
    background: var(--_warn);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  button {
    min-height: 34px;
    padding: 0 12px;
    border: 1px solid var(--_line);
    border-radius: calc(var(--cell-ui-radius) * 1.5);
    background: var(--_panel);
    color: var(--_text);
    font: 600 14px var(--cell-ui-sans);
    cursor: pointer;
  }
  button:disabled {
    opacity: 0.5;
    cursor: default;
  }
  button:focus-visible {
    outline: 2px solid var(--_accent);
    outline-offset: 2px;
  }
</style>
