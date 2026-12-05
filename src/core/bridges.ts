// Bridges (yggi/webmidi#89, decision 013): a port with no device behind it, as a panel is, whose bytes the frontend
// carries between players over its own session. Pure: a bridge offered is a port whose messages go to a callback
// (`bridgePort`), and the notes held through a bridge taken are kept so that they are released when it goes
// (`BridgeNotes`). The keys, the book's side and the no-loop rule are `setups.ts`'s (`bridgeInKey`, `bridgeOutKey`,
// `withBridge`, `loops`); forwarding is `forward.ts`'s.

import type { Forward } from './forward';
import type { MidiPort } from './port';

/** Bytes a channel voice message of `status` takes, its status byte among them: 2 for a program change or channel pressure, else 3. */
const lengthOf = (status: number): number => ((status & 0xf0) === 0xc0 || (status & 0xf0) === 0xd0 ? 2 : 3);

/**
 * The channel voice messages in `data` (status 0x80–0xEF, each whole), in order; everything else dropped: a system
 * message (SysEx, the clock, Start and Stop: a bridge carries none, decision 013), a data byte with no status before
 * it (no running status: Web MIDI delivers whole messages), a message cut short. One array may hold several messages.
 */
export function channelVoiceOf(data: ArrayLike<number>): number[][] {
  const out: number[][] = [];
  let i = 0;
  while (i < data.length) {
    const status = data[i++]!;
    if (status < 0x80 || status >= 0xf0) continue;
    const message = [status];
    while (message.length < lengthOf(status) && i < data.length && data[i]! < 0x80) message.push(data[i++]!);
    if (message.length === lengthOf(status)) out.push(message);
  }
  return out;
}

/** What a bridge offered hands its messages to: the frontend's session, each channel voice message on its own, with the time it was given. */
export type BridgeSend = (data: number[], timestamp?: number) => void;

/**
 * A bridge offered as a port (decision 013): what is sent to it goes to `send`, the frontend's, in place of a
 * `MIDIOutput`, so `MidiOut` and the forwards of `forwardsOf` reach it as they reach a device. Only channel voice
 * messages pass, one at a time (`channelVoiceOf`); the timestamp is passed on as it came, on the page's clock.
 */
export function bridgePort(send: BridgeSend): MidiPort {
  return {
    send(data, timestamp) {
      for (const message of channelVoiceOf(data)) send(message, timestamp);
    },
  };
}

const NOTE_OFF = 0x80;
const NOTE_ON = 0x90;
const CONTROL_CHANGE = 0xb0;
const SUSTAIN = 64;
const PRESSURE = 0xd0;
const BEND = 0xe0;
/** The pitch bend's centre, as its two data bytes: 8192 = 0x2000. */
const CENTRE = [0x00, 0x40] as const;

/**
 * The notes held through each bridge taken, by where they were sent, so none is left sounding when a bridge goes
 * (decision 013, as decision 008's cut): the frontend notes each message it sent from a bridge's row (`sent`, the
 * forwards of `forwardsOf` as they were sent; a panel's as `{ output: panelKey(id), data }`), and when the frontend
 * says the bridge has gone (its link dropped, its sender withdrew it, this setup gave it up, a panic), `gone` gives a
 * note-off for each note still held, a sustain release for each pedal still down, the bend re-centred where it was
 * left off centre and the channel pressure zeroed where it was left above 0 (a bend left bent detunes the next note
 * anyone plays there), to the output and on the channel each was sent to, whatever the book says by then. Only what
 * the bridge itself left is reset: an output and channel it never bent or pressed is sent nothing.
 */
export class BridgeNotes {
  /**
   * By bridge name: by `output|channel|note`, a note held; by `output|channel|pedal`, the sustain pedal down; by
   * `output|channel|bend`, a bend off centre; by `output|channel|pressure`, channel pressure above 0. Each kept as the
   * message that resets it.
   */
  readonly #held = new Map<string, Map<string, Forward>>();

  /**
   * Messages sent from a bridge's row, noted: a note-on held until its note-off on the same output and channel, a
   * sustain pedal down until it is let up, a bend until it is back at the centre, channel pressure until it is back at 0.
   */
  sent(bridge: string, forwards: readonly Forward[]): void {
    for (const f of forwards) {
      const [status = 0, number = 0, value = 0] = f.data;
      const kind = status & 0xf0;
      const channel = status & 0x0f;
      if (kind === NOTE_ON || kind === NOTE_OFF) {
        const id = `${f.output}|${channel}|${number}`;
        if (kind === NOTE_ON && value > 0) this.#of(bridge).set(id, { output: f.output, data: [NOTE_OFF | channel, number, 0] });
        else this.#held.get(bridge)?.delete(id);
      } else if (kind === CONTROL_CHANGE && number === SUSTAIN) {
        const id = `${f.output}|${channel}|pedal`;
        if (value >= 64) this.#of(bridge).set(id, { output: f.output, data: [CONTROL_CHANGE | channel, SUSTAIN, 0] });
        else this.#held.get(bridge)?.delete(id);
      } else if (kind === BEND) {
        const id = `${f.output}|${channel}|bend`;
        if (number !== CENTRE[0] || value !== CENTRE[1]) this.#of(bridge).set(id, { output: f.output, data: [BEND | channel, ...CENTRE] });
        else this.#held.get(bridge)?.delete(id);
      } else if (kind === PRESSURE) {
        const id = `${f.output}|${channel}|pressure`;
        if (number > 0) this.#of(bridge).set(id, { output: f.output, data: [PRESSURE | channel, 0] });
        else this.#held.get(bridge)?.delete(id);
      }
    }
  }

  /** How many notes, pedals, bends and pressures are held through a bridge. */
  held(bridge: string): number {
    return this.#held.get(bridge)?.size ?? 0;
  }

  /**
   * The bridge gone: a reset for everything held through it (each note's off, then each pedal's up, then each bend
   * re-centred, then each pressure zeroed), and the bridge forgotten.
   */
  gone(bridge: string): Forward[] {
    const held = [...(this.#held.get(bridge)?.values() ?? [])];
    this.#held.delete(bridge);
    const of = (kind: number) => held.filter((f) => (f.data[0]! & 0xf0) === kind);
    return [...of(NOTE_OFF), ...of(CONTROL_CHANGE), ...of(BEND), ...of(PRESSURE)];
  }

  #of(bridge: string): Map<string, Forward> {
    let held = this.#held.get(bridge);
    if (!held) this.#held.set(bridge, (held = new Map()));
    return held;
  }
}
