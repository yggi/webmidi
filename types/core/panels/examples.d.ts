import type { Panel } from './model';
/**
 * A panel to start from, and the test of the model (decision 005): eight channels, each a strip of one template (High on CC 10 + ch, Mid on 20 + ch, Mute on
 * 30 + ch, Level on CC ch), and a main fader of the panel's own. 8 strips, 32 controls in them, 33 in all.
 */
export declare const EXAMPLE_MIXER: Panel;
/**
 * A panel of every kind of control, to play a synth from: an XY pad on the filter (cutoff across, resonance up), the
 * bend and the modulation as faders, two program buttons' worth of switches, a 14-bit volume, an NRPN, the drum pads
 * on channel 10, and two octaves of keys.
 */
export declare const EXAMPLE_PLAY: Panel;
/**
 * A guide (decision 014): the band's energy as one controller, a fader driven by the source `energy` (0 … 1 in Jambot)
 * and bound to CC 14, a controller the MIDI specification leaves undefined, so it changes nothing on a device until a
 * person maps it there (a filter, a send, a light). The frontend glides the value over the bar, so nothing jumps.
 */
export declare const EXAMPLE_ENERGY: Panel;
/**
 * A guide (decision 014): the next section's kind as a program change, a knob driven by the source `section` (the
 * kind's index, 0 … 11 in Jambot) and bound to `program` over 0 … 11, so kind n sends program n (shown as n + 1 on
 * most devices). The frontend drives it one bar before each section starts, since a groovebox queues a pattern change
 * to the end of the pattern playing; an offset of programs is the binding's range, changed in the editor.
 */
export declare const EXAMPLE_SECTION: Panel;
