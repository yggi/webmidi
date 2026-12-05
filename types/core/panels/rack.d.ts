/**
 * The panels a setup has active, playing (decision 007): one `PanelRuntime` for each, kept while its panel is the
 * same, so a panel plays on, and follows what it is sent, whether or not a view shows it. A panel taken out, or
 * replaced by an edit, is silenced first, and what that sends is handed back to be sent on its row.
 */
import type { PanelLibrary } from './library';
import { PanelRuntime, type DriveOptions } from './runtime';
export declare class PanelRack {
    private readonly options;
    private readonly playing;
    /** `options`: the sources the frontend drives and the rate bound's interval (decision 014), given to every runtime it makes. */
    constructor(options?: DriveOptions);
    /**
     * The panels active now, by id, from the library: runtimes made for those new or changed, and each one gone or
     * replaced silenced, its note-offs returned by panel id. One the library lacks has no runtime.
     */
    sync(active: readonly string[], library: PanelLibrary): {
        panel: string;
        data: number[];
    }[];
    /** A panel's runtime, or undefined: not active, or not in the library. */
    runtime(id: string): PanelRuntime | undefined;
    /**
     * A source's value given to every panel active (decision 014, `PanelRuntime.drive`): what each sends, by panel id, on
     * its row, with the time given.
     */
    drive(source: string, value: number, time: number): {
        panel: string;
        data: number[];
        time: number;
    }[];
    /** Messages for panels (`panelForwardsOf`) handed to each one's runtime. */
    receive(forwards: readonly {
        readonly panel: string;
        readonly data: readonly number[];
    }[]): void;
}
