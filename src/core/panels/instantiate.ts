/**
 * A panel instantiated (decision 005): its groups repeated, its templates filled in, every expression given its
 * number, so what is left is what is drawn and played: a tree of groups and controls, each control with a key and its
 * bindings as plain numbers. Whatever can't be resolved is said in words (`errors`) and left out, binding by binding:
 * a panel with a mistake in it still plays the rest.
 */
import { compileExpression, type Expression, type Scope } from './expr';
import {
  isGroup,
  MAX_DEPTH,
  type Binding,
  type BindingKind,
  type Cell,
  type Control,
  type ControlType,
  type Group,
  type NodePath,
  type Num,
  OVERRIDE_PATH,
  type Panel,
  type PanelNode,
} from './model';

/** The most controls and groups a panel instantiates to; what is past it is left out, and said. */
export const MAX_INSTANCES = 2000;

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
export const MAX_NUMBER: Readonly<Record<BindingKind, number | null>> = { cc: 127, cc14: 31, note: 127, program: null, bend: null, pressure: null, nrpn: 16383, rpn: 16383 };
/** The largest value a kind carries. */
export const MAX_VALUE: Readonly<Record<BindingKind, number>> = { cc: 127, cc14: 16383, note: 127, program: 127, bend: 16383, pressure: 127, nrpn: 16383, rpn: 16383 };

/** The controls a source can drive (decision 014): those with one value, which their bindings carry. */
export const DRIVABLE: readonly ControlType[] = ['button', 'switch', 'knob', 'fader'];

const DEFAULT_KEYS = { low: 48, high: 72 };

/** A control with the numbers an override gives it set (decision 014), or a reason it can't take one, in words. */
function patched(c: Control, fields: Readonly<Record<string, number>>): Control | string {
  let next: Control = c;
  for (const [path, n] of Object.entries(fields)) {
    const m = OVERRIDE_PATH.exec(path)!;
    const field = m[2]!;
    if (field === 'value') {
      if (!(n >= 0 && n <= 1)) return `${path}: ${n} is no value (0 to 1).`;
      next = { ...next, value: n };
    } else if (field === 'low' || field === 'high' || field === 'at') next = { ...next, [field]: n };
    else {
      const i = Number(m[3]);
      const b = next.bind?.[i];
      if (!b) return `${path}: “${c.id}” has no binding ${i}.`;
      const what = m[4]!;
      const changed =
        what === 'number' || what === 'channel'
          ? { ...b, [what]: n }
          : { ...b, range: (m[5] === '0' ? [n, b.range?.[1] ?? MAX_VALUE[b.kind]] : [b.range?.[0] ?? 0, n]) as readonly [Num, Num] };
      next = { ...next, bind: next.bind!.map((x, j) => (j === i ? changed : x)) };
    }
  }
  return next;
}
const DEFAULT_PADS: readonly number[] = [36, 38, 42, 46];

/**
 * A panel instantiated. With `sources` (the names of the values the frontend drives, decision 014), a control driven
 * by a source not among them, or one that can't be driven (not `DRIVABLE`), keeps its `drive` out and is said in
 * `errors`; without them (an editor that drives nothing), a control's `drive` is kept as written, and nothing is said.
 */
/** An instance's override numbers, by control id, by path. */
type Fields = Readonly<Record<string, Readonly<Record<string, number>>>>;

export function instantiate(panel: Panel, sources?: readonly string[]): PanelInstance {
  const errors: string[] = [];
  const controls: ControlInstance[] = [];
  const keys = new Set<string>();
  const compiled = new Map<string, Expression | string>();
  let count = 0;
  let full = false;

  /** Room for one more instance; said once when there is none. */
  const room = (): boolean => {
    if (count < MAX_INSTANCES) return (count++, true);
    if (!full) errors.push(`${panel.name}: more than ${MAX_INSTANCES} controls and groups; the rest is left out.`);
    full = true;
    return false;
  };

  /** A number's value in a scope, or null, said. */
  const valueOf = (v: Num, scope: Scope, where: string): number | null => {
    if (typeof v === 'number') return v;
    const names = Object.keys(scope);
    const id = `${names.join(',')}|${v}`;
    const e = compiled.get(id) ?? compileExpression(v, names);
    compiled.set(id, e);
    if (typeof e === 'string') return (errors.push(`${where}: ${e}`), null);
    return e(scope);
  };

  /** A whole number in a range, or null, said. */
  const whole = (v: Num, scope: Scope, lo: number, hi: number, where: string, what: string): number | null => {
    const n = valueOf(v, scope, where);
    if (n === null) return null;
    const r = Math.round(n);
    return r >= lo && r <= hi ? r : (errors.push(`${where}: ${r} is no ${what} (${lo} to ${hi}).`), null);
  };

  /** A channel 0–15 from one written 1–16, else the one inherited. */
  const channelOf = (v: Num | undefined, scope: Scope, inherited: number, where: string): number =>
    v === undefined ? inherited : (whole(v, scope, 1, 16, where, 'channel') ?? inherited + 1) - 1;

  /** Text with each `{…}` as its expression's value; one that can't be read is left as written, and said. */
  const labelOf = (text: string | undefined, scope: Scope, where: string): string =>
    (text ?? '').replace(/\{([^{}]*)\}/g, (written: string, source: string) => {
      const n = valueOf(source, scope, where);
      return n === null ? written : String(n);
    });

  const bound = (b: Binding, scope: Scope, channel: number, where: string): BoundMessage | null => {
    const max = MAX_NUMBER[b.kind];
    let number = 0;
    if (max !== null) {
      if (b.number === undefined) return (errors.push(`${where}: a ${b.kind} binding needs a number.`), null);
      const n = whole(b.number, scope, 0, max, where, `${b.kind} number`);
      if (n === null) return null;
      number = n;
    }
    const top = MAX_VALUE[b.kind];
    const end = (v: Num | undefined, fallback: number): number => {
      const n = v === undefined ? fallback : valueOf(v, scope, where);
      return n === null ? fallback : Math.max(0, Math.min(top, Math.round(n)));
    };
    return { kind: b.kind, channel: channelOf(b.channel, scope, channel, where), number, lo: end(b.range?.[0], 0), hi: end(b.range?.[1], top), axis: b.axis ?? 'x' };
  };

  /** A control's source, or undefined, said: one the frontend doesn't offer, or a control that can't be driven. */
  const driveOf = (c: Control, key: string): string | undefined => {
    if (!DRIVABLE.includes(c.type)) return (errors.push(`${key}: a ${c.type} can’t be driven by “${c.drive}”; it stays where it is.`), undefined);
    if (sources && !sources.includes(c.drive!)) return (errors.push(`${key}: nothing here drives “${c.drive}”; it stays where it is.`), undefined);
    return c.drive;
  };

  const control = (c: Control, scope: Scope, channel: number, key: string, source: NodePath): ControlInstance => {
    const at = c.at === undefined || c.drive === undefined ? null : valueOf(c.at, scope, key);
    const low = c.low ?? DEFAULT_KEYS.low;
    const high = Math.max(low, c.high ?? DEFAULT_KEYS.high);
    const drive = c.drive === undefined ? undefined : driveOf(c, key);
    const notes = c.type === 'keyboard' ? Array.from({ length: high - low + 1 }, (_, i) => low + i) : c.type === 'pads' ? (c.notes ?? DEFAULT_PADS) : [];
    const instance: ControlInstance = {
      kind: 'control',
      key,
      source,
      type: c.type,
      label: labelOf(c.label, scope, key),
      value: c.value ?? 0,
      channel,
      bindings: (c.bind ?? []).flatMap((b) => bound(b, scope, channel, key) ?? []),
      ...(drive !== undefined ? { drive, ...(at !== null ? { at: Math.round(at) } : {}) } : {}),
      ...(c.cell ? { cell: c.cell } : {}),
      notes,
      ...(c.size !== undefined ? { size: c.size } : {}),
      ...(c.tint !== undefined ? { tint: c.tint } : {}),
      ...(c.columns !== undefined ? { columns: c.columns } : {}),
      ...(c.labels && c.type === 'pads' ? { labels: c.labels.slice(0, notes.length) } : {}),
      ...(c.legend ? { legend: c.legend } : {}),
    };
    controls.push(instance);
    return instance;
  };

  /** One instance of a group: its children inline, in the scope it stands in, or a template's, in the scope `with` gives. */
  const body = (
    g: Group,
    scope: Scope,
    channel: number,
    key: string,
    depth: number,
    used: readonly string[],
    source: NodePath,
    fields: Fields,
  ): { columns?: number; children: InstanceNode[] } => {
    if (g.use === undefined) return { columns: g.columns, children: nodes(g.children ?? [], scope, channel, key, depth + 1, used, source, fields) };
    const t = panel.templates && Object.hasOwn(panel.templates, g.use) ? panel.templates[g.use]! : null;
    if (!t) return (errors.push(`${key}: there is no template “${g.use}”.`), { children: [] });
    if (used.includes(g.use)) return (errors.push(`${key}: the template “${g.use}” uses itself.`), { children: [] });
    const given: Record<string, number> = {};
    for (const p of t.params) {
      const v = g.with && Object.hasOwn(g.with, p) ? valueOf(g.with[p]!, scope, key) : (errors.push(`${key}: the template “${g.use}” needs “${p}”.`), null);
      if (v === null) return { children: [] };
      given[p] = v;
    }
    return { columns: g.columns ?? t.columns, children: nodes(t.children, given, channel, key, depth + 1, [...used, g.use], { template: g.use, at: [] }, fields) };
  };

  const group = (g: Group, scope: Scope, inherited: number, parent: string, depth: number, used: readonly string[], source: NodePath): GroupInstance[] => {
    const base = `${parent}${g.group}`;
    const one = (inner: Scope, key: string, value?: number): GroupInstance[] => {
      if (!room()) return [];
      const channel = channelOf(g.channel, inner, inherited, key);
      const override = value !== undefined && g.overrides && Object.hasOwn(g.overrides, String(value)) ? g.overrides[String(value)]! : undefined;
      const own = override?.label;
      // (an override's numbers read in the instance's scope, so a template's control takes them as plain numbers)
      const fields: Record<string, Record<string, number>> = {};
      for (const [path, v] of Object.entries(override?.fields ?? {})) {
        const n = valueOf(v, inner, key);
        if (n === null) continue;
        const id = path.slice(0, path.indexOf('.'));
        (fields[id] ??= {})[path] = n;
      }
      for (const id of Object.keys(fields)) if (!childIds(g).includes(id)) errors.push(`${key}: the override names “${id}”, which isn’t one of its controls; it is left out.`);
      const { columns, children } = body(g, inner, channel, key, depth, used, source, fields);
      return [
        {
          kind: 'group',
          key,
          source,
          label: labelOf(own ?? g.label, inner, key),
          ...(columns ? { columns } : {}),
          ...(g.cell ? { cell: g.cell } : {}),
          ...(g.tabs ? { tabs: g.tabs } : {}),
          ...(g.tint ? { tint: g.tint } : {}),
          children,
        },
      ];
    };
    if (!g.repeat) return one(scope, base);
    const from = valueOf(g.repeat.from, scope, base);
    const to = valueOf(g.repeat.to, scope, base);
    if (from === null || to === null) return [];
    const out: GroupInstance[] = [];
    for (let v = Math.round(from); v <= Math.round(to) && !full; v++) out.push(...one({ ...scope, [g.repeat.name]: v }, `${base}[${v}]`, v));
    return out;
  };

  /** The ids of a group's own controls, inline or its template's. */
  const childIds = (g: Group): string[] => {
    const children = g.use === undefined ? (g.children ?? []) : panel.templates && Object.hasOwn(panel.templates, g.use) ? panel.templates[g.use]!.children : [];
    return children.flatMap((n) => (isGroup(n) || n.id === undefined ? [] : [n.id]));
  };

  function nodes(
    children: readonly PanelNode[],
    scope: Scope,
    channel: number,
    parent: string,
    depth: number,
    used: readonly string[],
    home: NodePath,
    fields: Fields = {},
  ): InstanceNode[] {
    if (depth > MAX_DEPTH) return (errors.push(`${parent}: groups are nested more than ${MAX_DEPTH} deep.`), []);
    const prefix = parent ? `${parent}/` : '';
    return children.flatMap((n, i): InstanceNode[] => {
      const source: NodePath = { ...home, at: [...home.at, i] };
      if (isGroup(n)) {
        const made = group(n, scope, channel, prefix, depth, used, source);
        return made.filter((g) => (keys.has(g.key) ? (errors.push(`${g.key}: two groups under one name; the second is left out.`), false) : (keys.add(g.key), true)));
      }
      const key = `${prefix}${n.id ?? `#${i + 1}`}`;
      if (keys.has(key)) return (errors.push(`${key}: two controls under one id; the second is left out.`), []);
      if (!room()) return [];
      keys.add(key);
      const own = n.id !== undefined && Object.hasOwn(fields, n.id) ? patched(n, fields[n.id]!) : n;
      if (typeof own === 'string') errors.push(`${key}: ${own} The override is left out.`);
      return [control(typeof own === 'string' ? n : own, scope, channel, key, source)];
    });
  }

  const children = nodes(panel.children, {}, channelOf(panel.channel, {}, 0, panel.name), '', 1, [], { at: [] });
  return { id: panel.id, name: panel.name, ...(panel.columns ? { columns: panel.columns } : {}), children, controls, errors, truncated: full };
}
