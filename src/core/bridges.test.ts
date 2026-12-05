// Bridges (yggi/webmidi#89, decision 013): a bridge offered a column, a bridge taken a row, their keys kept by name,
// no bridge taken crossing a bridge offered, the notes held through a bridge released when it goes.
import { describe, expect, it } from 'vitest';
import { BridgeNotes, bridgePort, channelVoiceOf } from './bridges';
import { forwardsAsPlayed, forwardsOf, panelForwardsOf } from './forward';
import { playedBy, playsOf } from './plays';
import {
  activeSetup,
  addOutput,
  ANY_INPUT,
  AS_PLAYED,
  bridgeInKey,
  bridgeOf,
  bridgeOutKey,
  bridgesOf,
  chooseDevice,
  exportSetup,
  fit,
  hardwareOutputs,
  importSetup,
  isBridgeInKey,
  isBridgeOutKey,
  loops,
  MAX_BRIDGE_NAME,
  newBook,
  panelKey,
  readBook,
  withBridge,
  withClock,
  withCrossing,
  withPanelActive,
  withPlays,
  type SetupBook,
} from './setups';

const ANA = 'Ana’s keys';
const MINE = 'My lead';
const from = bridgeInKey(ANA);
const to = bridgeOutKey(MINE);

/** One device (o1), a bridge offered and a bridge taken, and a panel. */
function book(): SetupBook {
  let b = chooseDevice(newBook(), 'o1', { id: 'out-1', name: 'Synth' });
  b = withBridge(b, 'out', MINE, true);
  b = withBridge(b, 'in', ANA, true);
  return withPanelActive(b, 'mixer', true);
}

/** A channel voice message of every status 0x80–0xEF, whole. */
const everyVoice = (): number[][] => Array.from({ length: 0xf0 - 0x80 }, (_, i) => 0x80 + i).map((s) => ((s & 0xf0) === 0xc0 || (s & 0xf0) === 0xd0 ? [s, 7] : [s, 60, 100]));

describe('the keys of a bridge (decision 013)', () => {
  it('a bridge taken is a row `bridge-in:<name>`, a bridge offered a column `bridge-out:<name>`, and each reads back to its name', () => {
    expect([from, to]).toEqual(['bridge-in:Ana’s keys', 'bridge-out:My lead']);
    expect([isBridgeInKey(from), isBridgeOutKey(from), isBridgeInKey(to), isBridgeOutKey(to)]).toEqual([true, false, false, true]);
    expect([bridgeOf(from), bridgeOf(to), bridgeOf('in:Keys'), bridgeOf(panelKey('x')), bridgeOf('o1')]).toEqual([ANA, MINE, null, null, null]);
  });
});

describe('a setup’s bridges', () => {
  it('are offered and taken by name, in order, each once; the name trimmed, refused empty or over the limit', () => {
    let b = withBridge(withBridge(book(), 'out', '  Bass  ', true), 'out', MINE, true);
    expect(bridgesOf(activeSetup(b), 'out')).toEqual([MINE, 'Bass']);
    expect(bridgesOf(activeSetup(b), 'in')).toEqual([ANA]);
    const same = b;
    b = withBridge(b, 'in', '   ', false);
    b = withBridge(b, 'in', '', true);
    b = withBridge(b, 'in', 'x'.repeat(MAX_BRIDGE_NAME + 1), true);
    expect(b).toBe(same);
    expect(bridgesOf(activeSetup(withBridge(b, 'in', 'x'.repeat(MAX_BRIDGE_NAME), true)), 'in')).toEqual([ANA, 'x'.repeat(MAX_BRIDGE_NAME)]);
  });

  it('are no outputs: not counted, not numbered, sent no clock', () => {
    const b = book();
    expect(hardwareOutputs(activeSetup(b)).map((o) => o.key)).toEqual(['o1']);
    expect(fit(activeSetup(b), [{ id: 'out-1', name: 'Synth' }])).toEqual({ plugged: 1, of: 1 });
    expect(withClock(b, to, true)).toBe(b);
    expect(addOutput(b).key).toBe('o2');
  });

  it('a change to a named setup is its custom variant, as any change', () => {
    const b = withBridge(newBook(), 'out', MINE, true);
    expect(activeSetup(b).base).toBe('s1');
    expect(bridgesOf(b.setups[0]!, 'out')).toEqual([]);
  });

  it('given up, take their crossings with them in every context: an offer its column, a bridge taken its row and its Plays', () => {
    let b = book();
    for (const context of ['band', 'bay']) {
      b = withCrossing(b, context, 'in:Keys', to, 3);
      b = withCrossing(b, context, from, 'o1', 2);
      b = withCrossing(b, context, 'in:Keys', 'o1', 1);
    }
    b = withPlays(b, from, 'default');
    const out = activeSetup(withBridge(b, 'out', MINE, false));
    expect(out.bridgesOut).toBeUndefined();
    expect(out.routes).toEqual({ band: { 'in:Keys': { o1: 1 }, [from]: { o1: 2 } }, bay: { 'in:Keys': { o1: 1 }, [from]: { o1: 2 } } });
    const gone = activeSetup(withBridge(b, 'in', ANA, false));
    expect(gone.bridgesIn).toBeUndefined();
    expect(gone.plays).toEqual({});
    expect(gone.routes).toEqual({ band: { 'in:Keys': { [to]: 3, o1: 1 } }, bay: { 'in:Keys': { [to]: 3, o1: 1 } } });
  });

  it('are kept in the book and in a setup’s file, junk dropped, by name', () => {
    const kept = readBook(JSON.parse(JSON.stringify(withPlays(book(), from, 'default'))));
    expect([bridgesOf(activeSetup(kept), 'out'), bridgesOf(activeSetup(kept), 'in'), activeSetup(kept).plays]).toEqual([[MINE], [ANA], { [from]: 'default' }]);
    const raw = JSON.parse(JSON.stringify(book())) as { setups: Record<string, unknown>[] };
    raw.setups[1]!.bridgesOut = [' Bass ', 'Bass', '', 7, null, 'x'.repeat(MAX_BRIDGE_NAME + 1)];
    raw.setups[1]!.bridgesIn = 'Ana';
    const read = activeSetup(readBook(raw));
    expect([read.bridgesOut, read.bridgesIn]).toEqual([['Bass'], undefined]);
    const file = importSetup(newBook(), exportSetup(book()));
    if (typeof file === 'string') throw new Error(file);
    expect([bridgesOf(activeSetup(file), 'out'), bridgesOf(activeSetup(file), 'in')]).toEqual([[MINE], [ANA]]);
    expect((JSON.parse(exportSetup(book())) as { version: number }).version).toBe(2);
  });
});

describe('no loops: a bridge taken never crosses a bridge offered', () => {
  it('the rule is that pair alone', () => {
    expect(loops(from, to)).toBe(true);
    for (const [row, column] of [
      [from, 'o1'],
      [from, panelKey('mixer')],
      ['in:Keys', to],
      [panelKey('mixer'), to],
      ['lead', to],
      [to, from],
    ] as const)
      expect(loops(row, column)).toBe(false);
  });

  it('the matrix refuses the crossing, in any form, while the same row crosses an output and the same column takes an input', () => {
    const b = book();
    for (const value of [AS_PLAYED, 1, 16, [1, 3]]) expect(withCrossing(b, 'band', from, to, value)).toBe(b);
    expect(activeSetup(withCrossing(b, 'band', from, 'o1', 4)).routes.band).toEqual({ [from]: { o1: 4 } });
    expect(activeSetup(withCrossing(b, 'band', 'in:Keys', to, 4)).routes.band).toEqual({ 'in:Keys': { [to]: 4 } });
  });

  it('a book or a file that holds one is read without it', () => {
    const raw = JSON.parse(JSON.stringify(withCrossing(book(), 'band', from, 'o1', 2))) as { setups: { routes: Record<string, Record<string, Record<string, unknown>>> }[] };
    raw.setups[1]!.routes.band![from]![to] = 5;
    const read = readBook(raw);
    expect(activeSetup(read).routes.band).toEqual({ [from]: { o1: 2 } });
    const file = JSON.parse(exportSetup(book())) as { setup: { routes: unknown } };
    file.setup.routes = { band: { [from]: { [to]: 5, o1: 1 } } };
    const imported = importSetup(newBook(), JSON.stringify(file));
    if (typeof imported === 'string') throw new Error(imported);
    expect(activeSetup(imported).routes.band).toEqual({ [from]: { o1: 1 } });
  });

  it('nothing is forwarded across one that a book was given by hand, nor through the row a bridge plays', () => {
    const b = book();
    const forged: SetupBook = { ...b, setups: b.setups.map((s) => (s.id === b.active ? { ...s, routes: { band: { [from]: { [to]: AS_PLAYED, o1: 2 } } } } : s)) };
    expect(forwardsOf(forged, 'band', from, [0x90, 60, 100])).toEqual([{ output: 'o1', data: [0x91, 60, 100] }]);
    // the lead's row crosses the offer: an input that plays the lead reaches it, a bridge taken that plays the lead doesn't
    let played = withCrossing(withCrossing(b, 'band', 'lead', to, 1), 'band', 'lead', 'o1', 1);
    played = withPlays(withPlays(played, from, { row: 'lead' }), 'in:Keys', { row: 'lead' });
    const rows = [{ id: 'lead' }];
    expect(forwardsAsPlayed(played, 'band', { id: 'k', name: 'Keys' }, rows, [0x90, 60, 100]).map((f) => f.output)).toEqual([to, 'o1']);
    expect(forwardsAsPlayed(played, 'band', from, rows, [0x90, 60, 100]).map((f) => f.output)).toEqual(['o1']);
  });
});

describe('what a bridge taken sends', () => {
  it('every channel voice message, to each output and panel its row crosses, re-channelled as an input’s', () => {
    let b = withCrossing(book(), 'band', from, 'o1', [2, 5]);
    b = withCrossing(b, 'band', from, panelKey('mixer'), AS_PLAYED);
    for (const data of everyVoice()) {
      expect(forwardsOf(b, 'band', from, data)).toEqual([2, 5].map((c) => ({ output: 'o1', data: [(data[0]! & 0xf0) | (c - 1), ...data.slice(1)] })));
      expect(panelForwardsOf(b, 'band', from, data)).toEqual([{ panel: 'mixer', data }]);
    }
    expect(forwardsOf(b, 'band', from, [0xf8])).toEqual([]);
  });

  it('nothing while the setup doesn’t take it, though a file kept its routes and its Plays', () => {
    const b = withPlays(withCrossing(withCrossing(book(), 'band', from, 'o1', 2), 'band', from, panelKey('mixer'), AS_PLAYED), from, 'default');
    const untaken: SetupBook = { ...b, setups: b.setups.map((s) => (s.id === b.active ? { ...s, bridgesIn: [] } : s)) };
    expect(forwardsOf(b, 'band', from, [0x90, 60, 100])).toHaveLength(1);
    expect(forwardsOf(untaken, 'band', from, [0x90, 60, 100])).toEqual([]);
    expect(panelForwardsOf(untaken, 'band', from, [0x90, 60, 100])).toEqual([]);
    expect(playedBy(b, from, [], [0x90, 60, 100])).toEqual({ plays: 'default', data: [0x90, 60, 100] });
    expect(playedBy(untaken, from, [], [0x90, 60, 100])).toBeNull();
    expect(forwardsAsPlayed(untaken, 'band', from, [], [0x90, 60, 100], 'o1')).toEqual([]);
  });

  it('plays nothing by default, and doesn’t follow every input’s choice', () => {
    const b = withPlays(book(), ANY_INPUT, 'default');
    expect(playsOf(b, from, [{ id: 'lead' }])).toBeNull();
    expect(playsOf(b, { id: 'k', name: 'Keys' }, [{ id: 'lead' }])).toBe('default');
    expect(playsOf(withPlays(b, from, { row: 'lead' }), from, [{ id: 'lead' }])).toBe('lead');
  });
});

describe('what reaches a bridge offered', () => {
  it('a row’s crossing of its column, every channel voice message, while the setup offers it', () => {
    const b = withCrossing(book(), 'band', 'in:Keys', to, AS_PLAYED);
    for (const data of everyVoice()) expect(forwardsOf(b, 'band', 'in:Keys', data)).toEqual([{ output: to, data }]);
    const withdrawn: SetupBook = { ...b, setups: b.setups.map((s) => (s.id === b.active ? { ...s, bridgesOut: [] } : s)) };
    expect(forwardsOf(withdrawn, 'band', 'in:Keys', [0x90, 60, 100])).toEqual([]);
  });

  it('its port hands each channel voice message to the frontend, with the time given, and nothing else', () => {
    const got: [number[], number | undefined][] = [];
    const port = bridgePort((data, at) => got.push([data, at]));
    for (const data of everyVoice()) port.send(data, 12.5);
    expect(got).toEqual(everyVoice().map((data) => [data, 12.5]));
    got.length = 0;
    port.send([0xf8]);
    port.send([0xfa]);
    port.send([0xf0, 0x7e, 0x7f, 0x06, 0x01, 0xf7]);
    port.send([60, 100]);
    port.send([0x90, 60]);
    expect(got).toEqual([]);
    port.send([0x90, 60, 100, 0xf8, 0xc0, 5, 0xf0, 1, 2, 0xf7, 0x80, 60, 0], 3);
    expect(got).toEqual([
      [[0x90, 60, 100], 3],
      [[0xc0, 5], 3],
      [[0x80, 60, 0], 3],
    ]);
  });

  it('channelVoiceOf drops a message cut short by the next status', () => {
    expect(channelVoiceOf([0x90, 60, 0xb0, 7, 100])).toEqual([[0xb0, 7, 100]]);
    expect(channelVoiceOf(new Uint8Array([0xe0, 0, 64]))).toEqual([[0xe0, 0, 64]]);
  });
});

describe('the notes held through a bridge taken, released when it goes (decision 008’s cut)', () => {
  it('a note held is released where it was sent, on the channel it was sent on; one let go, or struck at velocity 0, is not', () => {
    const notes = new BridgeNotes();
    notes.sent(ANA, [
      { output: 'o1', data: [0x91, 60, 100] },
      { output: 'o2', data: [0x95, 60, 100] },
      { output: 'o1', data: [0x91, 62, 100] },
      { output: 'o1', data: [0x91, 64, 100] },
    ]);
    notes.sent(ANA, [
      { output: 'o1', data: [0x81, 62, 0] },
      { output: 'o1', data: [0x91, 64, 0] },
    ]);
    expect(notes.held(ANA)).toBe(2);
    expect(notes.gone(ANA)).toEqual([
      { output: 'o1', data: [0x81, 60, 0] },
      { output: 'o2', data: [0x85, 60, 0] },
    ]);
    expect([notes.held(ANA), notes.gone(ANA)]).toEqual([0, []]);
  });

  it('a sustain pedal down is let up after the notes, and one let up is not', () => {
    const notes = new BridgeNotes();
    notes.sent(ANA, [
      { output: 'o1', data: [0xb0, 64, 127] },
      { output: 'o1', data: [0x90, 60, 90] },
      { output: 'o2', data: [0xb3, 64, 64] },
      { output: 'o2', data: [0xb3, 64, 63] },
      { output: 'o1', data: [0xb0, 7, 100] },
    ]);
    expect(notes.gone(ANA)).toEqual([
      { output: 'o1', data: [0x80, 60, 0] },
      { output: 'o1', data: [0xb0, 64, 0] },
    ]);
  });

  it('a bend left off centre is re-centred and channel pressure left above 0 zeroed, only where the bridge left them so', () => {
    const notes = new BridgeNotes();
    notes.sent(ANA, [
      { output: 'o1', data: [0xe1, 0, 96] },
      { output: 'o1', data: [0xd1, 70] },
      { output: 'o1', data: [0x91, 60, 100] },
      { output: 'o2', data: [0xe0, 0x7f, 0x7f] },
      { output: 'o2', data: [0xe0, 0x00, 0x40] },
      { output: 'o2', data: [0xd4, 30] },
      { output: 'o2', data: [0xd4, 0] },
      { output: 'o2', data: [0xe5, 0x01, 0x40] },
      { output: 'o1', data: [0xb1, 64, 127] },
    ]);
    expect(notes.held(ANA)).toBe(5);
    expect(notes.gone(ANA)).toEqual([
      { output: 'o1', data: [0x81, 60, 0] },
      { output: 'o1', data: [0xb1, 64, 0] },
      { output: 'o1', data: [0xe1, 0x00, 0x40] },
      { output: 'o2', data: [0xe5, 0x00, 0x40] },
      { output: 'o1', data: [0xd1, 0] },
    ]);
  });

  it('a bend and a pressure are kept per output and channel: two channels bent on one output are both re-centred', () => {
    const notes = new BridgeNotes();
    notes.sent(ANA, [
      { output: 'o1', data: [0xe0, 0, 0] },
      { output: 'o1', data: [0xe1, 0, 0] },
      { output: 'o1', data: [0xd0, 9] },
      { output: 'o1', data: [0xd1, 9] },
    ]);
    expect(notes.gone(ANA)).toEqual([
      { output: 'o1', data: [0xe0, 0x00, 0x40] },
      { output: 'o1', data: [0xe1, 0x00, 0x40] },
      { output: 'o1', data: [0xd0, 0] },
      { output: 'o1', data: [0xd1, 0] },
    ]);
  });

  it('every bend but the centre, and every pressure but 0, is reset; the centre and 0 are not', () => {
    for (let v = 0; v < 16384; v++) {
      const notes = new BridgeNotes();
      notes.sent(ANA, [{ output: 'o1', data: [0xe2, v & 0x7f, v >> 7] }]);
      expect([v, notes.gone(ANA)]).toEqual([v, v === 8192 ? [] : [{ output: 'o1', data: [0xe2, 0x00, 0x40] }]]);
    }
    for (let v = 0; v < 128; v++) {
      const notes = new BridgeNotes();
      notes.sent(ANA, [{ output: 'o1', data: [0xd2, v] }]);
      expect([v, notes.gone(ANA)]).toEqual([v, v === 0 ? [] : [{ output: 'o1', data: [0xd2, 0] }]]);
    }
  });

  it('one bridge’s going releases its own notes only', () => {
    const notes = new BridgeNotes();
    notes.sent(ANA, [{ output: 'o1', data: [0x90, 60, 100] }]);
    notes.sent('Ben', [{ output: 'o1', data: [0x90, 61, 100] }]);
    expect(notes.gone(ANA)).toEqual([{ output: 'o1', data: [0x80, 60, 0] }]);
    expect(notes.held('Ben')).toBe(1);
  });

  it('by what was sent, not by the book: a crossing changed or the bridge given up still releases the note where it sounds', () => {
    let b = withCrossing(book(), 'band', from, 'o1', 3);
    const notes = new BridgeNotes();
    notes.sent(ANA, forwardsOf(b, 'band', from, [0x90, 60, 100]));
    b = withCrossing(b, 'band', from, 'o1', 9);
    b = withBridge(b, 'in', ANA, false);
    expect(forwardsOf(b, 'band', from, [0x80, 60, 0])).toEqual([]);
    expect(notes.gone(ANA)).toEqual([{ output: 'o1', data: [0x82, 60, 0] }]);
  });
});
