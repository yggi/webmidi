import type { DrumMap } from './drum-presets';
import { type Address, type NamedControl } from './named';
import { type PortOption } from './port';
/** The channels notes rotate over on a device (MPE-style, for microtonal pieces), first to last, 1–16. */
export interface MpeRange {
    readonly from: number;
    readonly to: number;
}
/**
 * What is true of a device, kept by its port's name and shared by every setup (decision 002): a Circuit's drum map is
 * set once, wherever it is plugged in. Whether it is sent clock is the setup's (`Setup.clock`), a row of the matrix.
 */
export interface DeviceProfile {
    /** General MIDI drum note to the note it sends (`drum-presets.ts`). */
    readonly drums: DrumMap;
    /** Its pitch-bend range, in semitones each way, 1–96. */
    readonly bend: number;
    /** The channels its notes rotate over, or null: each row on its own channel. */
    readonly mpe: MpeRange | null;
    /** How much earlier it is sent, in ms, 0–1000: its own latency, measured (yggi/jambot#472). */
    readonly latency: number;
    /**
     * Its controls by name (decision 017), optional: a driver's and the ones a person learned, so a route can be read by
     * name. Absent when it has none; a reader from before drops the field and keeps the rest.
     */
    readonly controls?: readonly NamedControl[];
}
/** An output of a setup: the device it sends to (by id and name, as `ChosenPorts` keeps them), under a key its routes are kept by. */
export interface SetupOutput {
    readonly key: string;
    readonly id: string;
    readonly name: string;
}
/**
 * What a crossing sends, from a row to an output (decision 010): a channel 1–16, or `AS_PLAYED` (0), an input's message
 * on the channel it came in on, or a set of 2 or more distinct channels, ascending, each message sent once on each (a
 * voice layered on one device). A set of one is the bare number, so a crossing of one channel is spelled one way. A
 * crossing is a set of channels or as played, never both. A crossing that is absent sends nothing.
 */
export type Crossing = number | readonly number[];
/** An input row's crossing that keeps the channel a message came in on. */
export declare const AS_PLAYED = 0;
/**
 * A crossing in its one spelling, or undefined: no crossing. A number is kept when it is 0 (`AS_PLAYED`) or a channel
 * 1–16; an array is a set of channels, its elements not channels 1–16 (0 among them: as played isn't mixed in) dropped,
 * the rest sorted and deduped, and a set of one is its number. Anything else is no crossing.
 */
export declare function crossingFrom(v: unknown): Crossing | undefined;
/** The channels a crossing sends on, ascending: a number's own, a set's, and none as played (it keeps each message's own). */
export declare const channelsOf: (c: Crossing) => readonly number[];
/** A context's routes: a row's id to its crossings, by output key. */
export type Routes = Readonly<Record<string, Readonly<Record<string, Crossing>>>>;
/**
 * What an input or a panel plays (yggi/webmidi#43, decision 003; #71): `'none'`, not heard at all; `'default'`, heard, playing what the
 * frontend plays by default (the open sheet, the Muse's lead); or one of the frontend's rows, kept by its id and by its
 * role (`'lead'`, `'drums'`), so a row a frontend doesn't have falls to its row of that role, else to the default.
 */
export type PlaysChoice = 'none' | 'default' | {
    readonly row: string;
    readonly role?: string;
};
/**
 * A named setup: the outputs in order, what each input plays, and the routes of each context it names. A change
 * to a named setup is kept as its custom variant (`base`), saved at once, until the person overwrites the named setup
 * with it, saves it under a new name, or discards it (decision 002).
 */
export interface Setup {
    readonly id: string;
    readonly name: string;
    /** A custom variant's: the id of the named setup it was changed from. A named setup has none. */
    readonly base?: string;
    /**
     * At least one; an output with id `'none'` is a slot with no device, and `BUILT_IN` (first, once at most) is this
     * device's own sound, which sends no MIDI.
     */
    readonly outputs: readonly SetupOutput[];
    /**
     * What each input plays, by its row (`in:<name>`): one mechanism for whether it is heard and what it drives, the same
     * in every context, as the clock is. `ANY_INPUT`'s is every input's without one of its own; an input with neither is
     * not heard. Where an input's messages are sent is its row's crossings, apart from this. A panel's row
     * (`panel:<id>`, #71) takes a choice too, by default `'none'` and never `ANY_INPUT`'s: a panel is heard by no
     * frontend row unless it says so.
     */
    readonly plays: Readonly<Record<string, PlaysChoice>>;
    /**
     * By context, a name the frontend chooses (`piece:<title>` in Cell studio, `band` in Jambot, `bay` standalone): its
     * routes. Rows are the frontend's, and the inputs' (`inputRow`).
     */
    readonly routes: Readonly<Record<string, Routes>>;
    /** The outputs sent MIDI clock (24 ticks a beat, Start, Stop, Continue), by key: the matrix's clock row, in every context. */
    readonly clock: readonly string[];
    /**
     * The control panels active in it, by id, in order (decision 007): each a row of the matrix for what it sends and a
     * column for what it is sent, both under `panelKey`. The panels themselves are kept apart, in a library
     * (`@yggi/webmidi/panels`); one this names that the library lacks is shown as missing, its crossings kept.
     */
    readonly panels?: readonly string[];
    /**
     * The bridges this setup offers, by name, in order (decision 013): each a column of the matrix (`bridgeOutKey`), whose
     * messages go to a callback the frontend gives in place of a port (`bridgePort`), and which the frontend's session
     * carries to another player. No port, no profile, no clock: not an entry of `outputs`.
     */
    readonly bridgesOut?: readonly string[];
    /**
     * The bridges this setup takes, by the name they were offered under, in order (decision 013): each a row of the
     * matrix (`bridgeInKey`), whose messages the frontend hands in, routed like an input's. Kept by name, as a port is
     * (decision 006), so the setup finds a bridge again when it is offered in another session.
     */
    readonly bridgesIn?: readonly string[];
}
/** Everything kept: the device profiles, the setups (at least one) and which is in use. */
export interface SetupBook {
    readonly version: 1;
    readonly devices: Readonly<Record<string, DeviceProfile>>;
    /** The profile of a device with none of its own. */
    readonly defaults: DeviceProfile;
    readonly setups: readonly Setup[];
    readonly active: string;
}
/** Where a book is kept: a frontend's storage (web's `localBookStore`), or memory in a test. */
export interface BookStore {
    /** What was kept, as it was parsed: anything, since it is read with `readBook`; null for nothing. */
    load(): unknown;
    save(book: SetupBook): void;
}
/** The row of an input, by its port's name (its id when it has none); `ANY_INPUT` is every input the frontend hears. */
export declare const inputRow: (port: PortOption) => string;
export declare const ANY_INPUT = "in:*";
export declare const DEFAULT_PROFILE: DeviceProfile;
/**
 * This device's own sound (a synth, the built-in voices), as an output of a setup: a column of the matrix like a
 * device's, whose crossings say which of the frontend's rows it plays (`HEARD`). It has no port, no channels, no clock
 * and no profile, sends no MIDI (`hardwareOutputs` leaves it out) and isn't counted as a device a setup needs
 * (`fit`). Kept in the setup, so a setup can be MIDI only, or not; first, so a narrow matrix keeps it in view.
 */
export declare const BUILT_IN: SetupOutput;
/** A row's crossing of the built-in: it plays there (any crossing does: the built-in has no channels). */
export declare const HEARD = 1;
/** Whether an output is the built-in. */
export declare const isBuiltIn: (o: {
    readonly id: string;
}) => boolean;
/** Whether a setup has the built-in. */
export declare const hasBuiltIn: (setup: Setup) => boolean;
/** A setup's outputs that send MIDI: all but the built-in. */
export declare const hardwareOutputs: (setup: Setup) => SetupOutput[];
/** What a custom variant is called after its named setup: "Home - custom". */
export declare const CUSTOM = " - custom";
/** A book with one setup, one output and no device: a first visit. */
export declare function newBook(): SetupBook;
/** A profile kept, each field checked on its own, the rest from `base`. */
export declare function readProfile(v: unknown, base?: DeviceProfile): DeviceProfile;
/** A book from what was kept: anything; junk is dropped field by field, and nothing usable is a new book. */
export declare function readBook(v: unknown): SetupBook;
/** The book kept in `store`, or, when nothing is kept, `first()` (a frontend's store from before, migrated), saved at once. */
export declare function loadBook(store: BookStore, first?: () => SetupBook | null): SetupBook;
/** A store in memory, for a test or a page that keeps nothing. */
export declare function memoryStore(initial?: unknown): BookStore & {
    kept: unknown;
};
/** The setup in use. */
export declare const activeSetup: (book: SetupBook) => Setup;
/** A device's profile, by its port's name: its own, or the book's defaults. */
export declare const profileOf: (book: SetupBook, name: string) => DeviceProfile;
/** What a crossing of the setup in use sends, or undefined: nothing. */
export declare const crossingOf: (book: SetupBook, context: string, row: string, output: string) => Crossing | undefined;
/**
 * The port plugged in now for each of a setup's outputs, in their order, or null: not plugged in, a slot with no
 * device, the built-in. One port serves one output (`matchPorts`).
 */
export declare const pluggedOf: (outputs: readonly PortOption[], plugged: readonly PortOption[]) => (PortOption | null)[];
/** The ports plugged in that no output of a setup is: what could be added to it. */
export declare function spareOf(setup: Setup, plugged: readonly PortOption[]): PortOption[];
/** How many of a setup's devices are plugged in, of how many it has (slots with no device not counted). */
export declare function fit(setup: Setup, plugged: readonly PortOption[]): {
    plugged: number;
    of: number;
};
/**
 * The setup to suggest when the one in use misses a device: another whose every device is plugged in (the one with the
 * most devices first), or null: the one in use has all its own, or no other does.
 */
export declare function suggestSetup(book: SetupBook, plugged: readonly PortOption[]): Setup | null;
/** The named setup the one in use is a custom variant of, or null: the one in use is as saved. */
export declare function changedFrom(book: SetupBook): Setup | null;
/** The named setup overwritten with its custom variant in use, which goes; the book as it is when none is. */
export declare function overwrite(book: SetupBook): SetupBook;
/** The custom variant in use discarded, and its named setup put back in use. */
export declare function discard(book: SetupBook): SetupBook;
/** A device's profile changed (by its port's name), each value clamped to what it may be. */
export declare function withProfile(book: SetupBook, name: string, change: Partial<DeviceProfile>): SetupBook;
/** A device's named controls (decision 017): its own profile's, none when it has no profile of its own. */
export declare const controlsOf: (book: SetupBook, name: string) => readonly NamedControl[];
/** A device's controls by address, to name what a route carries: a learned name over a driver's (`indexControls`). */
export declare const controlIndexOf: (book: SetupBook, name: string) => ReadonlyMap<string, NamedControl>;
/** A device's control named, or renamed: one per address and source, a new name taking the place of the old. */
export declare function withControl(book: SetupBook, name: string, control: NamedControl): SetupBook;
/** A device's name for an address let go: one source's (by default every source's). */
export declare function withoutControl(book: SetupBook, name: string, at: Address, source?: string): SetupBook;
/**
 * A crossing of the setup in use set (a channel 1–16, a set of them, or `AS_PLAYED`: `crossingFrom`'s one spelling), or
 * cleared (undefined, no channel in range). A bridge taken never crosses a bridge offered (`loops`, decision 013): the
 * book as it is.
 */
export declare function withCrossing(book: SetupBook, context: string, row: string, output: string, value: Crossing | undefined): SetupBook;
/** An output added to the setup in use, under a key of its own: its key, and the book. */
export declare function addOutput(book: SetupBook, device?: PortOption): {
    book: SetupBook;
    key: string;
};
/** An output given another device: its routes stay, under its key. The built-in is no device's: the book as it is. */
export declare function chooseDevice(book: SetupBook, key: string, device: PortOption): SetupBook;
/**
 * An output removed, with its crossings in every context. A setup keeps one output, so the last is left with no device
 * instead, its routes kept for the next device chosen.
 */
export declare function removeOutput(book: SetupBook, key: string): SetupBook;
/**
 * The built-in put in the setup in use, first, hearing the rows given by context (`{ band: ['lead', 'bass'] }`), or
 * taken out with its crossings (`on` false). The book as it is when it already is so.
 */
export declare function withBuiltIn(book: SetupBook, on: boolean, heard?: Readonly<Record<string, readonly string[]>>): SetupBook;
/** Whether the built-in of the setup in use plays a row in a context: it is there, and the row crosses it. */
export declare const builtInHears: (book: SetupBook, context: string, row: string) => boolean;
/** An output of the setup in use sent clock, or not (an output it doesn't have: the book as it is). */
export declare function withClock(book: SetupBook, key: string, on: boolean): SetupBook;
/** A panel's row and its column in the matrix, by its id: what it sends is routed from the one, what it is sent to the other. */
export declare const panelKey: (id: string) => string;
/** Whether a row or a column is a panel's. */
export declare const isPanelKey: (key: string) => boolean;
/** The panels active in a setup, by id. */
export declare const panelsOf: (setup: Setup) => readonly string[];
/**
 * A panel made active in the setup in use, last, or taken out of it with its crossings in every context: its row's,
 * and those of its column in every other row. The book as it is when it already is so.
 */
export declare function withPanelActive(book: SetupBook, id: string, on: boolean): SetupBook;
/** The longest name a bridge is kept under (decision 013): a longer one is no bridge's. */
export declare const MAX_BRIDGE_NAME = 64;
/** A bridge's side: `'out'`, offered by this setup, a column; `'in'`, taken from another player, a row. */
export type BridgeSide = 'in' | 'out';
/** The row of a bridge taken, by the name it was offered under (decision 013): routed like an input's. */
export declare const bridgeInKey: (name: string) => string;
/** The column of a bridge offered, by its name (decision 013): rows cross it as they cross an output. */
export declare const bridgeOutKey: (name: string) => string;
/** Whether a row is a bridge taken. */
export declare const isBridgeInKey: (key: string) => boolean;
/** Whether a column is a bridge offered. */
export declare const isBridgeOutKey: (key: string) => boolean;
/** A bridge's name from its row's or its column's key, or null: the key is no bridge's. */
export declare const bridgeOf: (key: string) => string | null;
/**
 * Whether a crossing would feed one player's bridge back to another (decision 013): a bridge taken (`bridge-in:`) never
 * crosses a bridge offered (`bridge-out:`), since A → B → A would loop. `withCrossing` refuses it, `readBook` and
 * `importSetup` drop it, and `forwardsOf` sends none.
 */
export declare const loops: (row: string, output: string) => boolean;
/** The bridges a setup offers (`'out'`) or takes (`'in'`), by name, in order. */
export declare const bridgesOf: (setup: Setup, side: BridgeSide) => readonly string[];
/**
 * A bridge offered (`'out'`) or taken (`'in'`) by the setup in use, last, by its name (trimmed; empty or longer than
 * `MAX_BRIDGE_NAME`: the book as it is), or given up with its crossings in every context: an offer's column in every
 * row, a bridge taken its row and its Plays choice. The book as it is when it already is so. The notes held through a
 * bridge taken are the frontend's to release when it goes (`BridgeNotes.gone`).
 */
export declare function withBridge(book: SetupBook, side: BridgeSide, name: string, on: boolean): SetupBook;
/** Whether an output of the setup in use is sent clock. */
export declare const sendsClock: (book: SetupBook, key: string) => boolean;
/**
 * What an input plays, by its row (`inputRow(port)`, or `ANY_INPUT` for every input's), or a panel, by its row
 * (`panelKey(id)`), in the setup in use: a choice, or undefined to drop its own and follow `ANY_INPUT`'s (a panel with
 * none is not heard). A change to a named setup, as any.
 */
export declare function withPlays(book: SetupBook, input: string, choice: PlaysChoice | undefined): SetupBook;
/** Another setup put in use (an id the book doesn't have: the book as it is). */
export declare const useSetup: (book: SetupBook, id: string) => SetupBook;
/** The setup in use saved as a named setup under a new name (made free), and put in use; a custom variant saved so goes. */
export declare function saveAs(book: SetupBook, name: string): SetupBook;
/** A named setup renamed, and its custom variant with it (blank, or a variant: as it was). */
export declare function renameSetup(book: SetupBook, id: string, name: string): SetupBook;
/**
 * A setup removed, a named one with its custom variant. Removing the one in use puts the first named setup left in use;
 * removing the last named setup leaves a blank one in its place, since a book keeps one. The devices' profiles stay.
 */
export declare function removeSetup(book: SetupBook, id: string): SetupBook;
/** A device's profile forgotten: it follows the book's defaults again, in every setup. */
export declare function forgetDevice(book: SetupBook, name: string): SetupBook;
/** A setup as a file's text (`.midisetup.json`): the setup, and the profiles of its devices that the book has. */
export declare function exportSetup(book: SetupBook, id?: string): string;
/**
 * A setup's file added to the book and put in use, or why it can't be. A device's profile in the file is taken only
 * where the book has none: the book's own are this rig's, shared by every setup (decision 002). Its name is made free.
 */
export declare function importSetup(book: SetupBook, text: string): SetupBook | string;
