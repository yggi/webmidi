import { type PanelInstance } from './instantiate';
import type { Panel } from './model';
/** A control's values, each 0 … 1; `y` is an `xy`'s second. */
export interface ControlValue {
    readonly x: number;
    readonly y: number;
}
/**
 * A value the frontend can drive (decision 014): its name, as a panel file names it, and its range, the value at a
 * control's 0 and at its 1 (a range may run downward). Jambot's: `energy` 0 … 1, `section` the next section's kind by
 * index; they are the frontend's, not webmidi's vocabulary.
 */
export interface DriveSource {
    readonly name: string;
    readonly range: readonly [number, number];
}
/** What a runtime is told of the frontend's drives: the sources it offers, and the rate bound's interval. */
export interface DriveOptions {
    readonly sources?: readonly DriveSource[];
    /**
     * The least time between two driven messages of one binding, in the units of the times `drive` is given (seconds,
     * as `OutNote.time`): Jambot's step. Not given (or not a number 0 or more), `DRIVE_INTERVAL`; 0 bounds nothing.
     */
    readonly interval?: number;
}
/** The rate bound's interval when a frontend gives none (decision 014): a sixteenth at 120 bpm, 0.125 s. */
export declare const DRIVE_INTERVAL = 0.125;
/** A message a drive sends, with the time the frontend gave it: it is sent stamped, as the frontend's notes are. */
export interface TimedMessage {
    readonly data: number[];
    readonly time: number;
}
export declare class PanelRuntime {
    /** The panel as it was given: a rack keeps a runtime while this is the same. */
    readonly source: Panel;
    readonly panel: PanelInstance;
    private readonly byKey;
    private readonly values;
    /** By binding: the last number on the wire, sent or received (a note's: its velocity, 0 when off). */
    private readonly wire;
    private readonly held;
    /** By what a message is (`cc:0:7`), the bindings that read it. */
    private readonly readers;
    private readonly parameters;
    /** A keyboard's and a pads' notes sounding, as `key:note`. */
    private readonly struck;
    private readonly watchers;
    /** By source name: its range, and the controls it drives. */
    private readonly sources;
    /** By binding: when a drive last sent it. */
    private readonly drivenAt;
    private readonly interval;
    /**
     * Told whenever a control's value changes, by a touch or by what was received: a view that draws a runtime it
     * doesn't own (the panel plays on while the view is away). Returns how to stop being told.
     */
    watch(changed: () => void): () => void;
    private tell;
    /**
     * A panel to play. `options.sources` are the values the frontend drives (decision 014); a source whose name is used
     * twice keeps its first, and one whose range is not two different finite numbers is no source. Without sources, a
     * driven control is drawn and touched as any.
     */
    constructor(panel: Panel, options?: DriveOptions);
    /** A control's values now; a key the panel has none for reads 0. */
    value(key: string): ControlValue;
    /** The person's finger is on it: nothing received moves it until `lift`. */
    press(key: string): void;
    lift(key: string): void;
    /** The person set it (each value held to 0 … 1; one left out stays): the messages that sends. */
    move(key: string, to: Partial<ControlValue>): number[][];
    /** What a binding sends for a value, when it is not what is already on the wire. */
    private send;
    /**
     * A message the panel's column was sent: the keys of the controls it moved, for a view to redraw. Each binding that
     * speaks this message takes its value, and none of it is sent back; a control being held is left where it is.
     */
    receive(data: ArrayLike<number>): string[];
    /**
     * A source's value given (decision 014): every control it drives moved to it, through its bindings, as a touch moves
     * a control, each message carrying `time` (the frontend sends it stamped, ahead, as its notes). A binding sends only
     * when its number on the wire changes, and at most once per interval (`DriveOptions.interval`): a drive sooner moves
     * the control and sends nothing for that binding, and the next one past the interval sends where the control is then.
     * A control being held is not moved, and takes the next drive once it is let go. A cue (`at`) is on while the
     * value, rounded, is its own and off elsewhere, in the source's own units: arriving, it sends each binding at its 1
     * (a note's on), whatever it sent before; leaving, it sends only a note's off. A source not offered, or a value or
     * a time that is no number, moves nothing.
     */
    drive(source: string, value: number, time: number): TimedMessage[];
    /** A key of a `keyboard` or a pad of a `pads` struck: its note-on, once until it is released; nothing for a note it hasn't. */
    strike(key: string, note: number, velocity?: number): number[][];
    unstrike(key: string, note: number): number[][];
    /**
     * Everything sounding released: each note struck, and each note a control holds on (its control back at 0), for a
     * view that closes, so no note hangs. Nothing is held after it.
     */
    silence(): number[][];
}
