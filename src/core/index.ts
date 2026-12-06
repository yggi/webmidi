/**
 * `@yggi/webmidi/core`: the family's MIDI layer, the pure part. No DOM, no Web MIDI, no timers: ports and clocks come in
 * as interfaces (`MidiPort`, `PortAccess`, `OutputClock`), so it runs in a browser, a worker or node alike.
 */
// Messages in: notes and the sustain pedal off the wire, the computer's keys, the on-screen keyboard.
export * from './surfaces';
// The wire itself, both ways: every channel message, 14-bit controllers, NRPNs and RPNs.
export * from './messages';
// Named controls: a message in words, a control known by its name, a learner (decision 016).
export * from './named';
export * from './keyboard';
export * from './drum-presets';
// Ports: what a connection is, and adopting the ones chosen as they come and go.
export * from './port';
export * from './routing';
// Time: the audio clock against the page's, which timestamps read.
export * from './clock';
// What a page adds to a message it passes on, measured.
export * from './thru';
// The link measured: probes, the loop and the page lag, its stability, a tier (speculative), and a report.
export * from './link';
// Out: notes, with their bends and channels, and the clock.
export * from './bend';
export * from './rotation';
export * from './out';
export * from './clock-out';
// SysEx: whole messages out of a byte stream, as a device's protocol reads them.
export * from './sysex';
// Setups: device profiles, named setups and their routes, the book that keeps them, and the frontends' stores migrated.
export * from './setups';
export * from './forward';
// Bridges: a port the frontend carries between players (decision 013).
export * from './bridges';
export * from './plays';
export * from './input-kinds';
export * from './setup-ports';
export * from './setups-from';
