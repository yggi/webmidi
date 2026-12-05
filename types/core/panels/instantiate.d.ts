import { type BindingKind, type Cell, type ControlType, type NodePath, type Panel } from './model';
/** The most controls and groups a panel instantiates to; what is past it is left out, and said. */
export declare const MAX_INSTANCES = 2000;
/** A binding with its numbers: the channel 0–15, as on the wire. */
export interface BoundMessage {
    readonly kind: BindingKind;
    readonly channel: number;
    /** The controller, note or parameter; 0 for a kind that has none. */
    readonly number: number;
    /** What the control's value 0 and 1 are on the wire. */
    readonly lo: number;
    readonly hi: number;
    readonly axis: 'x' | 'y';
}
export interface ControlInstance {
    readonly kind: 'control';
    /** Its place in the panel, the same each time the panel is instantiated: `strips[3]/level`. */
    readonly key: string;
    /** Where it is defined: every instance of one definition has the same, so an editor finds and marks them all. */
    readonly source: NodePath;
    readonly type: ControlType;
    readonly label: string;
    /** Where it starts, 0 … 1. */
    readonly value: number;
    /** 0–15: what a `keyboard`'s and a `pads`' notes go out on. */
    readonly channel: number;
    readonly bindings: readonly BoundMessage[];
    /** The source that drives it (decision 014), where the frontend offers it; one it doesn't is left out, and said. */
    readonly drive?: string;
    /** With `drive`, the source's value it is a cue for (decision 014): on there, off elsewhere. */
    readonly at?: number;
    readonly cell?: Cell;
    /** A `keyboard`'s and a `pads`' notes, in order. */
    readonly notes: readonly number[];
    /** How it looks (webmidi#95): its unit's multiple, its colour, a `pads`' row and the text on each pad (one for each of its notes at most). */
    readonly size?: number;
    readonly tint?: string;
    readonly columns?: number;
    readonly labels?: readonly string[];
    /** Small print above its label (a device's second function). */
    readonly legend?: string;
}
export interface GroupInstance {
    readonly kind: 'group';
    readonly key: string;
    readonly source: NodePath;
    readonly label: string;
    readonly columns?: number;
    readonly cell?: Cell;
    /** Its children one at a time, by a tab each; its colour (webmidi#95). */
    readonly tabs?: boolean | 'left';
    readonly tint?: string;
    readonly children: readonly InstanceNode[];
}
export type InstanceNode = ControlInstance | GroupInstance;
export interface PanelInstance {
    readonly id: string;
    readonly name: string;
    readonly columns?: number;
    readonly children: readonly InstanceNode[];
    /** Every control, in the order drawn. */
    readonly controls: readonly ControlInstance[];
    /** What couldn't be resolved, each as `where: why`. */
    readonly errors: readonly string[];
    /** Whether it ran past `MAX_INSTANCES`, the rest left out. */
    readonly truncated: boolean;
}
/** The largest `number` a kind takes (from 0); null for a kind that has none. */
export declare const MAX_NUMBER: Readonly<Record<BindingKind, number | null>>;
/** The largest value a kind carries. */
export declare const MAX_VALUE: Readonly<Record<BindingKind, number>>;
/** The controls a source can drive (decision 014): those with one value, which their bindings carry. */
export declare const DRIVABLE: readonly ControlType[];
export declare function instantiate(panel: Panel, sources?: readonly string[]): PanelInstance;
