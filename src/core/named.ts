// Lifted from yggi/cell-universe src/core/midi/describe.ts and src/core/midi/controls.ts @ ac7ff8d (its decision 027):
// a message told in words, a control known by its name, and a learner. Changed here: a control's kinds are the panel
// bindings' (`BindingKind`), an NRPN or RPN is read by `ParameterReader`, and the bend and pressure are learned too.
/**
 * Named controls (decision 016): a channel and a message known by a name and the part of a device it belongs to, not by
 * its number alone, as a panel's binding speaks it (`{ kind, number }` on a channel). A frontend's driver names what a
 * vendor documents; a person names the rest, learned from what the device sends (`Learner`). And any message told in
 * words, for a log. Everything here reads; nothing sends.
 */
import { ParameterReader, readChannelMessage, type ChannelMessage, type ParameterChange } from './messages';
import type { BindingKind } from './panels/model';

/**
 * The kinds a named control may be: the panels' `BINDING_KINDS`, spelled here so this module (which `setups.ts` imports,
 * and `panels/model.ts` imports that) takes only a type from the panels and makes no import cycle; a test holds the two equal.
 */
export const CONTROL_KINDS = ['cc', 'cc14', 'note', 'program', 'bend', 'pressure', 'nrpn', 'rpn'] as const satisfies readonly BindingKind[];

/** What a message is, in a word: its channel message's kind, a SysEx, or a system message by name. */
export type MessageKind =
  | 'note-on'
  | 'note-off'
  | 'poly-pressure'
  | 'cc'
  | 'program'
  | 'pressure'
  | 'bend'
  | 'sysex'
  | 'mtc'
  | 'song-position'
  | 'song-select'
  | 'tune'
  | 'clock'
  | 'start'
  | 'continue'
  | 'stop'
  | 'active-sensing'
  | 'reset'
  | 'unknown';

/** A message told: its kind, its channel 1–16 (as a device's manual counts), its number and value, a SysEx's maker. */
export interface MessageWords {
  readonly kind: MessageKind;
  readonly channel?: number;
  /** A note's, a controller's or a program's number (a program 0–127, as on the wire). */
  readonly number?: number;
  readonly value?: number;
  /** A SysEx's maker, for an ID in `SYSEX_MAKERS`. */
  readonly maker?: string;
  readonly text: string;
}

/** The SysEx IDs a frontend of the family meets, and the universal ones (the MMA's list), by their bytes in hex. */
export const SYSEX_MAKERS: Readonly<Record<string, string>> = {
  '00 20 29': 'Novation',
  '00 20 76': 'Teenage Engineering',
  '00 20 32': 'Behringer',
  '00 21 1d': 'Polyend',
  '7e': 'Universal non-real-time',
  '7f': 'Universal real-time',
  '41': 'Roland',
  '42': 'Korg',
  '43': 'Yamaha',
  '47': 'Akai',
};

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
/** A note's name, 60 as C4 (scientific pitch; some manuals call it C3). */
export const noteName = (n: number): string => `${NAMES[n % 12]}${Math.floor(n / 12) - 1}`;

/** Bytes as hex, upper case, spaced: `F0 7E 7F F7`. */
export const hexBytes = (data: ArrayLike<number>): string => Array.from(data, (b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');

/** A SysEx's maker, by its one- or three-byte ID, if `SYSEX_MAKERS` knows it. */
export function sysexMaker(data: ArrayLike<number>): string | undefined {
  if (data[0] !== 0xf0 || data.length < 2) return undefined;
  const id = data[1] === 0 ? [data[1], data[2] ?? 0, data[3] ?? 0] : [data[1]!];
  return SYSEX_MAKERS[hexBytes(id).toLowerCase()];
}

const SYSTEM: Readonly<Record<number, MessageKind>> = {
  0xf1: 'mtc',
  0xf2: 'song-position',
  0xf3: 'song-select',
  0xf6: 'tune',
  0xf8: 'clock',
  0xfa: 'start',
  0xfb: 'continue',
  0xfc: 'stop',
  0xfe: 'active-sensing',
  0xff: 'reset',
};

/** A whole message told in words: a channel message by `readChannelMessage`, the rest by the MIDI 1.0 specification's status bytes. */
export function describeMessage(data: ArrayLike<number>): MessageWords {
  const status = data[0] ?? 0;
  if (status === 0xf0) {
    const maker = sysexMaker(data);
    return { kind: 'sysex', ...(maker ? { maker } : {}), text: `SysEx ${maker ?? 'of an unknown maker'}, ${data.length} bytes` };
  }
  if (status >= 0xf1) {
    const kind = SYSTEM[status] ?? 'unknown';
    if (kind === 'song-position') {
      const value = (data[1] ?? 0) | ((data[2] ?? 0) << 7);
      return { kind, value, text: `Song position ${value}` };
    }
    if (kind === 'song-select') return { kind, number: data[1] ?? 0, text: `Song ${data[1] ?? 0}` };
    return { kind, text: kind === 'unknown' ? `Unknown ${hexBytes([status])}` : kind[0]!.toUpperCase() + kind.slice(1).replace('-', ' ') };
  }
  const m = readChannelMessage(data);
  if (!m) return { kind: 'unknown', text: `Unknown ${hexBytes(data)}` };
  const channel = m.channel + 1;
  switch (m.type) {
    case 'note_on':
      return m.velocity === 0
        ? { kind: 'note-off', channel, number: m.note, value: 0, text: `Note off ${noteName(m.note)} (${m.note})` }
        : { kind: 'note-on', channel, number: m.note, value: m.velocity, text: `Note on ${noteName(m.note)} (${m.note}) velocity ${m.velocity}` };
    case 'note_off':
      return { kind: 'note-off', channel, number: m.note, value: m.velocity, text: `Note off ${noteName(m.note)} (${m.note})` };
    case 'poly_aftertouch':
      return { kind: 'poly-pressure', channel, number: m.note, value: m.pressure, text: `Pressure ${noteName(m.note)} ${m.pressure}` };
    case 'control_change':
      return { kind: 'cc', channel, number: m.code, value: m.value, text: `CC ${m.code} = ${m.value}` };
    case 'program_change':
      return { kind: 'program', channel, number: m.program, text: `Program ${m.program + 1}` };
    case 'channel_aftertouch':
      return { kind: 'pressure', channel, value: m.pressure, text: `Pressure ${m.pressure}` };
    case 'pitch_bend':
      return { kind: 'bend', channel, value: m.bend, text: `Bend ${m.bend >= 8192 ? '+' : ''}${m.bend - 8192}` };
  }
}

/** What a log hides unless asked: the clock's ticks and active sensing, a stream rather than events. */
export const isStream = (kind: MessageKind): boolean => kind === 'clock' || kind === 'active-sensing';

/** A control known by its name: where it is (a channel and a message, as a binding speaks it), what it is, and who named it. */
export interface NamedControl {
  readonly name: string;
  /** The part of the device it belongs to: Synth 1, the drums, the project. */
  readonly part?: string;
  /** 1–16. */
  readonly channel: number;
  readonly kind: BindingKind;
  /** A controller's or a note's number (0–127), an NRPN's or an RPN's (0–16383, MSB × 128 + LSB); none for a program change, the bend or pressure. */
  readonly number?: number;
  /** Who named it, in a word: `driver` (a vendor's document), `learned` (a person), or the frontend's own. */
  readonly source: string;
  /** What its values mean, in order from 0, where they mean something. */
  readonly values?: readonly string[];
}

/** A name's, a part's or a value's length at most; a source's word at most `MAX_SOURCE`. */
export const MAX_NAME = 64;
export const MAX_SOURCE = 32;
/** How many named controls a device keeps at most, and how many meanings a control's values. */
export const MAX_CONTROLS = 1024;
export const MAX_VALUES = 128;

const text = (v: unknown, max: number): string | undefined => (typeof v === 'string' && v.trim() && v.trim().length <= max ? v.trim() : undefined);
const whole = (v: unknown, lo: number, hi: number): v is number => Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;

/** The number a kind carries, if it carries one: 0–127, 0–31 for `cc14` (its coarse half), 0–16383 for an NRPN or an RPN. */
const numberBound = (kind: BindingKind): number | undefined =>
  kind === 'cc' || kind === 'note' ? 127 : kind === 'cc14' ? 31 : kind === 'nrpn' || kind === 'rpn' ? 16383 : undefined;

/** A named control kept, each field checked (decision 017), or none: a name, a channel 1–16, a kind and its number are needed. */
export function readNamedControl(v: unknown): NamedControl | undefined {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
  const o = v as Record<string, unknown>;
  const name = text(o.name, MAX_NAME);
  const kind = CONTROL_KINDS.find((k) => k === o.kind);
  if (!name || !kind || !whole(o.channel, 1, 16)) return undefined;
  const bound = numberBound(kind);
  if (bound !== undefined && !whole(o.number, 0, bound)) return undefined;
  const part = text(o.part, MAX_NAME);
  const values = Array.isArray(o.values) ? o.values.slice(0, MAX_VALUES).map((x) => (typeof x === 'string' ? x.slice(0, MAX_NAME) : '')) : undefined;
  return {
    name,
    ...(part ? { part } : {}),
    channel: o.channel,
    kind,
    ...(bound !== undefined ? { number: o.number as number } : {}),
    source: text(o.source, MAX_SOURCE) ?? 'learned',
    ...(values?.length ? { values } : {}),
  };
}

/** A device's named controls kept: each checked, junk dropped, one per address and source (the first), at most `MAX_CONTROLS`. */
export function readNamedControls(v: unknown): NamedControl[] {
  if (!Array.isArray(v)) return [];
  const out: NamedControl[] = [];
  const seen = new Set<string>();
  for (const x of v) {
    const c = readNamedControl(x);
    if (!c) continue;
    const key = `${c.source}|${addressOf(c)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(c);
    if (out.length === MAX_CONTROLS) break;
  }
  return out;
}

/** Where a control is: its channel, its kind and its number, as a key. */
export type Address = Pick<NamedControl, 'channel' | 'kind' | 'number'>;

const NUMBERED: readonly BindingKind[] = ['cc', 'cc14', 'note', 'nrpn', 'rpn'];

export const addressOf = (c: Address): string => `${c.channel}:${c.kind}:${NUMBERED.includes(c.kind) ? (c.number ?? '') : ''}`;

/** A control's address in words: `CH 1 · CC 74`, `CH 16 · NRPN 0:3`. */
export function addressText(c: Address): string {
  const n = c.number ?? 0;
  const what: Record<BindingKind, string> = {
    cc: `CC ${n}`,
    cc14: `CC ${n} (14-bit)`,
    note: `note ${n}`,
    program: 'program',
    bend: 'bend',
    pressure: 'pressure',
    nrpn: `NRPN ${n >> 7}:${n & 0x7f}`,
    rpn: `RPN ${n >> 7}:${n & 0x7f}`,
  };
  return `CH ${c.channel} · ${what[c.kind]}`;
}

/** Where a message goes, if a control can be there: a CC, a note (on or off), a program change, the bend, pressure; or a parameter a `ParameterReader` read. */
export function addressOfMessage(m: ChannelMessage | ParameterChange): Address | undefined {
  const channel = m.channel + 1;
  switch (m.type) {
    case 'nrpn':
    case 'rpn':
      return { channel, kind: m.type, number: m.parameter };
    case 'control_change':
      return { channel, kind: 'cc', number: m.code };
    case 'note_on':
    case 'note_off':
      return { channel, kind: 'note', number: m.note };
    case 'program_change':
      return { channel, kind: 'program' };
    case 'pitch_bend':
      return { channel, kind: 'bend' };
    case 'channel_aftertouch':
      return { channel, kind: 'pressure' };
    default:
      return undefined;
  }
}

/**
 * Controls by address, for a label: where two name one address, the later source in `prefer` wins (by default a
 * learned name over a driver's), and among one source the first.
 */
export function indexControls(controls: readonly NamedControl[], prefer: readonly string[] = ['driver', 'learned']): ReadonlyMap<string, NamedControl> {
  const rank = (c: NamedControl) => prefer.indexOf(c.source);
  const map = new Map<string, NamedControl>();
  for (const c of controls) {
    const key = addressOf(c);
    const was = map.get(key);
    if (!was || rank(c) > rank(was)) map.set(key, c);
  }
  return map;
}

/** The parts of a device by channel, as its controls name them: a channel's first part, a learned name's before a driver's. */
export function partsByChannel(controls: readonly NamedControl[]): ReadonlyMap<number, string> {
  const parts = new Map<number, string>();
  for (const c of [...controls].sort((a, b) => Number(b.source === 'learned') - Number(a.source === 'learned'))) if (c.part && !parts.has(c.channel)) parts.set(c.channel, c.part);
  return parts;
}

/** The control changes that carry a parameter rather than being controls of their own: data entry, the NRPN and RPN selects. */
export const isParameterPlumbing = (m: ChannelMessage): boolean => m.type === 'control_change' && [6, 38, 98, 99, 100, 101].includes(m.code);

/** An address heard while learning: how often, the values it took, its last, and on which port. */
export interface HeardControl extends Address {
  readonly count: number;
  readonly low: number;
  readonly high: number;
  readonly last: number;
  readonly port?: string;
}

/**
 * Addresses heard, folded one message at a time: a knob turned shows as one CC with its range; an NRPN or RPN as one,
 * its select and data entry folded into it; notes, program changes, the bend and pressure as they come. One row per port
 * and address, the latest first.
 */
export class Learner {
  readonly #heard = new Map<string, HeardControl>();
  readonly #parameters = new ParameterReader();

  /** A message heard, as its bytes; a system message or a SysEx is passed over. */
  take(data: ArrayLike<number>, port?: string): void {
    const m = readChannelMessage(data);
    if (!m) return;
    const parameter = this.#parameters.read(m);
    if (!parameter && isParameterPlumbing(m)) return;
    if (m.type === 'note_off' || (m.type === 'note_on' && m.velocity === 0) || m.type === 'poly_aftertouch') return;
    const at = addressOfMessage(parameter ?? m);
    if (!at) return;
    const value = parameter
      ? parameter.value
      : m.type === 'control_change'
        ? m.value
        : m.type === 'note_on'
          ? m.velocity
          : m.type === 'program_change'
            ? m.program
            : m.type === 'pitch_bend'
              ? m.bend
              : m.type === 'channel_aftertouch'
                ? m.pressure
                : 0;
    const key = `${port ?? ''}|${addressOf(at)}`;
    const was = this.#heard.get(key);
    this.#heard.delete(key);
    this.#heard.set(key, {
      ...at,
      count: (was?.count ?? 0) + 1,
      low: Math.min(was?.low ?? value, value),
      high: Math.max(was?.high ?? value, value),
      last: value,
      ...(port !== undefined ? { port } : {}),
    });
  }

  /** What was heard, the latest first. */
  heard(): HeardControl[] {
    return [...this.#heard.values()].reverse();
  }

  /** Forget what was heard, and what each channel had selected. */
  clear(): void {
    this.#heard.clear();
    this.#parameters.reset();
  }
}
