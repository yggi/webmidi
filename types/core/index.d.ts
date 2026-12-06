/**
 * `@yggi/webmidi/core`: the family's MIDI layer, the pure part. No DOM, no Web MIDI, no timers: ports and clocks come in
 * as interfaces (`MidiPort`, `PortAccess`, `OutputClock`), so it runs in a browser, a worker or node alike.
 */
export * from './surfaces';
export * from './messages';
export * from './named';
export * from './keyboard';
export * from './drum-presets';
export * from './port';
export * from './routing';
export * from './clock';
export * from './thru';
export * from './link';
export * from './bend';
export * from './rotation';
export * from './out';
export * from './clock-out';
export * from './sysex';
export * from './setups';
export * from './forward';
export * from './bridges';
export * from './plays';
export * from './input-kinds';
export * from './setup-ports';
export * from './setups-from';
