/**
 * `@yggi/webmidi/ui/panels`: control panels to play (decision 005), Svelte 5, shipped as source: `PanelView`, a panel
 * laid out and driven by core's `PanelRuntime`, `PanelEditor`, a panel edited, and `Keys`, the on-screen keyboard, which stands on its own too. The
 * view's knob, fader, XY pad, button and switch are cell-ui's (`@yggi/cell-ui/ui`, decision 018); its drum pads its own. A surface of its own, outside what
 * `@yggi/webmidi/ui` promises.
 */
export { default as PanelView } from './PanelView.svelte';
export { default as Keys } from './Keys.svelte';
export { default as PanelEditor } from './PanelEditor.svelte';
