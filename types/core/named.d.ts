/**
 * Named controls (decision 016): a channel and a message known by a name and the part of a device it belongs to, not by
 * its number alone, as a panel's binding speaks it (`{ kind, number }` on a channel). A frontend's driver names what a
 * vendor documents; a person names the rest, learned from what the device sends (`Learner`). And any message told in
 * words, for a log. Everything here reads; nothing sends.
 */
import { type ChannelMessage, type ParameterChange } from './messages';
import type { BindingKind } from './panels/model';
/**
 * The kinds a named control may be: the panels' `BINDING_KINDS`, spelled here so this module (which `setups.ts` imports,
 * and `panels/model.ts` imports that) takes only a type from the panels and makes no import cycle; a test holds the two equal.
 */
export declare const CONTROL_KINDS: readonly ["cc", "cc14", "note", "program", "bend", "pressure", "nrpn", "rpn"];
/** What a message is, in a word: its channel message's kind, a SysEx, or a system message by name. */
export type MessageKind = 'note-on' | 'note-off' | 'poly-pressure' | 'cc' | 'program' | 'pressure' | 'bend' | 'sysex' | 'mtc' | 'song-position' | 'song-select' | 'tune' | 'clock' | 'start' | 'continue' | 'stop' | 'active-sensing' | 'reset' | 'unknown';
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
export declare const SYSEX_MAKERS: Readonly<Record<string, string>>;
/** A note's name, 60 as C4 (scientific pitch; some manuals call it C3). */
export declare const noteName: (n: number) => string;
/** Bytes as hex, upper case, spaced: `F0 7E 7F F7`. */
export declare const hexBytes: (data: ArrayLike<number>) => string;
/** A SysEx's maker, by its one- or three-byte ID, if `SYSEX_MAKERS` knows it. */
export declare function sysexMaker(data: ArrayLike<number>): string | undefined;
/** A whole message told in words: a channel message by `readChannelMessage`, the rest by the MIDI 1.0 specification's status bytes. */
export declare function describeMessage(data: ArrayLike<number>): MessageWords;
/** What a log hides unless asked: the clock's ticks and active sensing, a stream rather than events. */
export declare const isStream: (kind: MessageKind) => boolean;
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
export declare const MAX_NAME = 64;
export declare const MAX_SOURCE = 32;
/** How many named controls a device keeps at most, and how many meanings a control's values. */
export declare const MAX_CONTROLS = 1024;
export declare const MAX_VALUES = 128;
/** A named control kept, each field checked (decision 017), or none: a name, a channel 1–16, a kind and its number are needed. */
export declare function readNamedControl(v: unknown): NamedControl | undefined;
/** A device's named controls kept: each checked, junk dropped, one per address and source (the first), at most `MAX_CONTROLS`. */
export declare function readNamedControls(v: unknown): NamedControl[];
/** Where a control is: its channel, its kind and its number, as a key. */
export type Address = Pick<NamedControl, 'channel' | 'kind' | 'number'>;
export declare const addressOf: (c: Address) => string;
/** A control's address in words: `CH 1 · CC 74`, `CH 16 · NRPN 0:3`. */
export declare function addressText(c: Address): string;
/** Where a message goes, if a control can be there: a CC, a note (on or off), a program change, the bend, pressure; or a parameter a `ParameterReader` read. */
export declare function addressOfMessage(m: ChannelMessage | ParameterChange): Address | undefined;
/**
 * Controls by address, for a label: where two name one address, the later source in `prefer` wins (by default a
 * learned name over a driver's), and among one source the first.
 */
export declare function indexControls(controls: readonly NamedControl[], prefer?: readonly string[]): ReadonlyMap<string, NamedControl>;
/** The parts of a device by channel, as its controls name them: a channel's first part, a learned name's before a driver's. */
export declare function partsByChannel(controls: readonly NamedControl[]): ReadonlyMap<number, string>;
/** The control changes that carry a parameter rather than being controls of their own: data entry, the NRPN and RPN selects. */
export declare const isParameterPlumbing: (m: ChannelMessage) => boolean;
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
export declare class Learner {
    #private;
    /** A message heard, as its bytes; a system message or a SysEx is passed over. */
    take(data: ArrayLike<number>, port?: string): void;
    /** What was heard, the latest first. */
    heard(): HeardControl[];
    /** Forget what was heard, and what each channel had selected. */
    clear(): void;
}
