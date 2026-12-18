/**
 * `@yggi/webmidi/ui/panels`: control panels to play (decision 005), Svelte 5, shipped as source: `PanelView`, a panel
 * laid out and driven by core's `PanelRuntime`, and `PanelEditor`, a panel edited. Every control the view draws is
 * cell-ui's (decision 018): the knob, fader, XY pad, button and switch from `@yggi/cell-ui/ui`, the keyboard and the
 * pads from `@yggi/cell-ui/widgets`. A surface of its own, outside what `@yggi/webmidi/ui` promises.
 */
export { default as PanelView } from './PanelView.svelte';
export { default as PanelEditor } from './PanelEditor.svelte';
