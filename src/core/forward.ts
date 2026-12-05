// What a crossing of an input's row sends (yggi/webmidi#32, decision 002: the inputs are rows of the matrix): one rule,
// where Cell studio and Jambot each wrote their own. Pure: the frontend sends the bytes to each output's port, with its
// own timestamp.

import type { PortOption } from './port';
import { isHeard, playsOf, type PlayableRow } from './plays';
import {
  activeSetup,
  ANY_INPUT,
  AS_PLAYED,
  bridgeOf,
  bridgesOf,
  BUILT_IN,
  channelsOf,
  inputRow,
  isBridgeInKey,
  isBridgeOutKey,
  isPanelKey,
  loops,
  panelKey,
  panelsOf,
  type Crossing,
  type Setup,
  type SetupBook,
} from './setups';

/** A message to send to one output of the setup in use, by its key. */
export interface Forward {
  readonly output: string;
  readonly data: readonly number[];
}

/**
 * A channel voice message as a crossing sends it: as it came (`AS_PLAYED`), or once on each channel of the crossing,
 * ascending, its channel replaced (decision 010); a crossing of one channel is the case of a set of one.
 */
const sent = (crossing: Crossing, bytes: readonly number[]): number[][] =>
  crossing === AS_PLAYED ? [[...bytes]] : channelsOf(crossing).map((channel) => [(bytes[0]! & 0xf0) | (channel - 1), ...bytes.slice(1)]);

/** Whether a row's messages may go anywhere: a bridge's row only while the setup takes it (decision 013). */
const open = (setup: Setup, row: string): boolean => !isBridgeInKey(row) || bridgesOf(setup, 'in').includes(bridgeOf(row)!);

/**
 * Whether a row's crossing of a column is sent here: not the built-in's (it plays a row and takes no MIDI), not a
 * panel's (`panelForwardsOf`: a panel is no port), a bridge offered's only while the setup offers it, and never a bridge
 * taken into one offered (`loops`, decision 013).
 */
const sends = (setup: Setup, row: string, output: string): boolean =>
  output !== BUILT_IN.key && !isPanelKey(output) && !loops(row, output) && (!isBridgeOutKey(output) || bridgesOf(setup, 'out').includes(bridgeOf(output)!));

/**
 * The messages a raw message on `row` sends, by the setup in use's crossings of that row in `context`: a channel voice
 * message (status 0x80–0xEF) once to each output crossed, once on each channel of the crossing (1–16, ascending: a
 * crossing may hold several, decision 010), its channel replaced, or kept as it came (`AS_PLAYED`); the built-in, which takes no MIDI, none, and a panel's column none here (`panelForwardsOf`: a panel is no port). Nothing else is forwarded: a system message (0xF0–0xFF: SysEx, the clock, Start and Stop, which are
 * the clock row's and a device's own) and a message with no status byte (Web MIDI delivers whole messages).
 *
 * Bridges (decision 013): a bridge offered is a column like an output's, under its key (`bridgeOutKey`), which the
 * frontend sends to the bridge's port (`bridgePort`); a bridge taken is a row (`bridgeInKey`) whose messages the
 * frontend hands in here, sending nothing while the setup doesn't take it, and never to a bridge offered.
 */
export function forwardsOf(book: SetupBook, context: string, row: string, data: ArrayLike<number>): Forward[] {
  const status = data[0] ?? 0;
  if (status < 0x80 || status >= 0xf0) return [];
  const setup = activeSetup(book);
  if (!open(setup, row)) return [];
  const routes = setup.routes;
  const crossings = Object.hasOwn(routes, context) && Object.hasOwn(routes[context]!, row) ? routes[context]![row]! : {};
  const bytes = Array.from(data);
  return Object.entries(crossings).flatMap(([output, crossing]) => (sends(setup, row, output) ? sent(crossing, bytes).map((data) => ({ output, data })) : []));
}

/** A message to hand to one panel active in the setup in use, by its id: its controls move by it (`PanelRuntime.receive`). */
export interface PanelForward {
  readonly panel: string;
  readonly data: readonly number[];
}

/**
 * The messages a raw message on `row` sends to panels (decision 007): once to each panel active in the setup in use
 * whose column the row crosses in `context`, re-channelled as `forwardsOf` does; never to the row's own panel, and
 * only channel voice messages. For an input, its own row and every input's (`ANY_INPUT`, where it is heard), a panel
 * sent the same bytes once.
 */
export function panelForwardsOf(book: SetupBook, context: string, row: string | PortOption, data: ArrayLike<number>): PanelForward[] {
  const status = data[0] ?? 0;
  if (status < 0x80 || status >= 0xf0) return [];
  const setup = activeSetup(book);
  if (typeof row === 'string' && !open(setup, row)) return [];
  const routes = Object.hasOwn(setup.routes, context) ? setup.routes[context]! : {};
  const rows = typeof row === 'string' ? [row] : [inputRow(row), ...(isHeard(setup, row) ? [ANY_INPUT] : [])];
  const bytes = Array.from(data);
  const out: PanelForward[] = [];
  for (const r of rows)
    for (const id of panelsOf(setup)) {
      const crossing = Object.hasOwn(routes, r) && Object.hasOwn(routes[r]!, panelKey(id)) ? routes[r]![panelKey(id)]! : undefined;
      if (crossing === undefined || r === panelKey(id)) continue;
      for (const data of sent(crossing, bytes))
        if (!out.some((o) => o.panel === id && o.data.length === data.length && o.data.every((b, i) => b === data[i]))) out.push({ panel: id, data });
    }
  return out;
}

/**
 * The messages a raw message from an input sends: by its own row (`in:<name>`), and by every input's (`ANY_INPUT`) if
 * the input is heard, as `ANY_INPUT` is every input heard (decision 003); the same bytes to one output sent once.
 */
export function forwardsOfInput(book: SetupBook, context: string, input: PortOption, data: ArrayLike<number>): Forward[] {
  const out: Forward[] = [];
  const every = isHeard(activeSetup(book), input) ? forwardsOf(book, context, ANY_INPUT, data) : [];
  for (const f of [...forwardsOf(book, context, inputRow(input), data), ...every])
    if (!out.some((o) => o.output === f.output && o.data.length === f.data.length && o.data.every((b, i) => b === f.data[i]))) out.push(f);
  return out;
}

/**
 * The messages a raw message from an input sends where the row it plays is sent (yggi/webmidi#29, decision 003): Cell
 * studio's keys thru, the keys heard on the voice they play; `input` may be a panel's row (`panelKey(id)`, #71) or a bridge taken (`bridgeInKey(name)`, decision 013). The row is what `playsOf` says among the frontend's `rows`;
 * playing the default, it is `defaultRow`, the frontend's (the open sheet's voice), or nothing without one; not heard,
 * nothing. Each message is re-channelled by that row's crossings, as `forwardsOf` does; a bridge taken's never reaches
 * a bridge offered through the row it plays (no loop, decision 013).
 */
export function forwardsAsPlayed(
  book: SetupBook,
  context: string,
  input: PortOption | string,
  rows: readonly PlayableRow[],
  data: ArrayLike<number>,
  defaultRow?: string,
): Forward[] {
  const source = typeof input === 'string' ? input : inputRow(input);
  if (!open(activeSetup(book), source)) return [];
  const played = playsOf(book, input, rows);
  const row = played === 'default' ? defaultRow : played;
  const out = row === undefined || row === null ? [] : forwardsOf(book, context, row, data);
  return isBridgeInKey(source) ? out.filter((f) => !isBridgeOutKey(f.output)) : out;
}
