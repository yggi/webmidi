import type { Panel } from './model';

/**
 * A panel to start from, and the test of the model (decision 005): eight channels, each a strip of one template (High on CC 10 + ch, Mid on 20 + ch, Mute on
 * 30 + ch, Level on CC ch), and a main fader of the panel's own. 8 strips, 32 controls in them, 33 in all.
 */
export const EXAMPLE_MIXER: Panel = {
  id: 'mixer',
  name: 'DM-8 mixer',
  templates: {
    strip: {
      params: ['ch'],
      columns: 1,
      children: [
        { type: 'knob', id: 'high', label: 'High', value: 0.5, bind: [{ kind: 'cc', number: '10 + ch' }] },
        { type: 'knob', id: 'mid', label: 'Mid', value: 0.5, bind: [{ kind: 'cc', number: '20 + ch' }] },
        { type: 'switch', id: 'mute', label: 'Mute', bind: [{ kind: 'cc', number: '30 + ch' }] },
        { type: 'fader', id: 'level', label: 'Level', bind: [{ kind: 'cc', number: 'ch' }] },
      ],
    },
  },
  children: [
    { group: 'strips', label: '{ch}', repeat: { name: 'ch', from: 1, to: 8 }, use: 'strip', with: { ch: 'ch' }, overrides: { '8': { label: 'FX' } } },
    { type: 'fader', id: 'main', label: 'Main', bind: [{ kind: 'cc', number: 40 }] },
  ],
};

/**
 * A panel of every kind of control, to play a synth from: an XY pad on the filter (cutoff across, resonance up), the
 * bend and the modulation as faders, two program buttons' worth of switches, a 14-bit volume, an NRPN, the drum pads
 * on channel 10, and two octaves of keys.
 */
export const EXAMPLE_PLAY: Panel = {
  id: 'play',
  name: 'Keys and pads',
  children: [
    {
      group: 'tone',
      label: 'TONE',
      columns: 2,
      children: [
        {
          type: 'xy',
          id: 'filter',
          label: 'Filter',
          value: 0.5,
          cell: { columns: 2 },
          bind: [
            { kind: 'cc', number: 74 },
            { kind: 'cc', number: 71, axis: 'y' },
          ],
        },
        { type: 'knob', id: 'volume', label: 'Volume', value: 0.8, bind: [{ kind: 'cc14', number: 7 }] },
        { type: 'knob', id: 'detune', label: 'Detune', value: 0.5, bind: [{ kind: 'nrpn', number: 300 }] },
      ],
    },
    {
      group: 'wheels',
      label: 'WHEELS',
      children: [
        { type: 'fader', id: 'bend', label: 'Bend', value: 0.5, bind: [{ kind: 'bend' }] },
        { type: 'fader', id: 'mod', label: 'Mod', bind: [{ kind: 'cc', number: 1 }] },
      ],
    },
    {
      group: 'play',
      label: 'PLAY',
      columns: 1,
      children: [
        {
          group: 'row',
          children: [
            { type: 'switch', id: 'hold', label: 'Hold', bind: [{ kind: 'cc', number: 64, channel: 1 }] },
            { type: 'button', id: 'accent', label: 'Accent', bind: [{ kind: 'note', number: 'ch + 35', channel: 'ch' }] },
            { type: 'pads', id: 'pads', label: 'Drums', notes: [36, 38, 42, 46] },
          ],
          repeat: { name: 'ch', from: 10, to: 10 },
          channel: 'ch',
        },
        { type: 'keyboard', id: 'keys', label: 'Keys', low: 48, high: 72 },
      ],
    },
  ],
};

/**
 * A guide (decision 014): the band's energy as one controller, a fader driven by the source `energy` (0 … 1 in Jambot)
 * and bound to CC 74, brightness, which most synths map to the filter's cutoff, so the band's intensity opens the filter
 * on any device the row is crossed to. The frontend glides the value over the bar, so nothing jumps.
 */
export const EXAMPLE_ENERGY: Panel = {
  id: 'energy',
  name: 'Energy guide',
  children: [{ type: 'fader', id: 'energy', label: 'Energy', drive: 'energy', bind: [{ kind: 'cc', number: 74 }] }],
};

/**
 * The section cue's table (decision 014): the program each kind of section sends, by the kind's index (Jambot's twelve,
 * `SECTION_TYPES`): the chain's six on programs 0 … 5, the six a song form adds on 8 … 13, a groovebox's second bank.
 */
export const SECTION_PROGRAMS: readonly number[] = [0, 1, 2, 3, 4, 5, 8, 9, 10, 11, 12, 13];

/**
 * A guide (decision 014): the next section's kind as a program change, through a table. A group repeated over `kind`
 * 0 … 11 holds one cue for each, a button driven by the source `section` (the kind's index in Jambot) `at` its kind and
 * bound to `program`; each instance's override sets the program its kind sends (`cue.bind[0].range[1]`), so the table
 * is data, edited per kind. The frontend drives it one bar before each section starts, since a groovebox queues a
 * pattern change to the end of the pattern playing.
 */
export const EXAMPLE_SECTION: Panel = {
  id: 'section',
  name: 'Section cue',
  children: [
    {
      group: 'kinds',
      label: '{kind}',
      repeat: { name: 'kind', from: 0, to: SECTION_PROGRAMS.length - 1 },
      overrides: Object.fromEntries(SECTION_PROGRAMS.map((program, kind) => [String(kind), { fields: { 'cue.bind[0].range[1]': program } }])),
      children: [{ type: 'button', id: 'cue', label: 'Cue', drive: 'section', at: 'kind', bind: [{ kind: 'program', range: [0, 'kind'] }] }],
    },
  ],
};
