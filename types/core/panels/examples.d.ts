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
 * and bound to CC 74, brightness, which most synths map to the filter's cutoff, so the band's intensity opens the filter
 * on any device the row is crossed to. The frontend glides the value over the bar, so nothing jumps.
 */
export declare const EXAMPLE_ENERGY: Panel;
/**
 * The section cue's table (decision 014): the program each kind of section sends, by the kind's index (Jambot's twelve,
 * `SECTION_TYPES`): the chain's six on programs 0 … 5, the six a song form adds on 8 … 13, a groovebox's second bank.
 */
export declare const SECTION_PROGRAMS: readonly number[];
/**
 * A guide (decision 014): the next section's kind as a program change, through a table. A group repeated over `kind`
 * 0 … 11 holds one cue for each, a button driven by the source `section` (the kind's index in Jambot) `at` its kind and
 * bound to `program`; each instance's override sets the program its kind sends (`cue.bind[0].range[1]`), so the table
 * is data, edited per kind. The frontend drives it one bar before each section starts, since a groovebox queues a
 * pattern change to the end of the pattern playing.
 */
export declare const EXAMPLE_SECTION: Panel;
