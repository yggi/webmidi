interface Props {
    notes: readonly number[];
    /** The text on each pad, in its notes' order. */
    labels?: readonly string[];
    /** How many pads stand in a row: four by default, fewer where there are fewer. */
    columns?: number;
    label: string;
    /** The velocity a pad strikes at. */
    velocity?: number;
    onstrike: (note: number, velocity: number) => void;
    onunstrike: (note: number) => void;
}
declare const Pads: import("svelte").Component<Props, {}, "">;
type Pads = ReturnType<typeof Pads>;
export default Pads;
