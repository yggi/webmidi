// Driven controls (yggi/webmidi#90, decision 014): a panel's control moved by a value the frontend gives, through its
// bindings, stamped with the time given, at most once per binding per interval, never while a hand holds it.
import { describe, expect, it } from 'vitest';
import { EXAMPLE_ENERGY, EXAMPLE_MIXER, EXAMPLE_SECTION, SECTION_PROGRAMS } from './examples';
import { MAX_NUMBER, MAX_VALUE, instantiate } from './instantiate';
import { withPanel, type PanelLibrary } from './library';
import { BINDING_KINDS, readPanel, type BindingKind, type Panel, type PanelNode } from './model';
import { PanelRack } from './rack';
import { DRIVE_INTERVAL, PanelRuntime, type DriveOptions } from './runtime';

const panel = (children: readonly PanelNode[]): Panel => ({ id: 'p', name: 'P', children });
const driven = (children: readonly PanelNode[], options: DriveOptions) => new PanelRuntime(panel(children), options);

/** A fader driven by `level` over the kind's whole value, bound to `kind` on channel 3 (a number in range where it takes one). */
const faderOf = (kind: BindingKind): PanelNode => ({
  type: 'fader',
  id: 'f',
  drive: 'level',
  bind: [{ kind, channel: 3, ...(MAX_NUMBER[kind] === null ? {} : { number: Math.min(MAX_NUMBER[kind]!, 21) }) }],
});

describe('a driven control in a panel file', () => {
  it('is read by its source’s name, as a name; anything else is dropped, field by field', () => {
    const read = readPanel({
      id: 'p',
      children: [
        { type: 'fader', id: 'a', drive: 'energy' },
        { type: 'fader', id: 'b', drive: 7 },
        { type: 'fader', id: 'c', drive: 'the energy' },
        { type: 'fader', id: 'd', drive: 'x'.repeat(33) },
      ],
    })!;
    expect(read.children).toEqual([
      { type: 'fader', id: 'a', drive: 'energy' },
      { type: 'fader', id: 'b' },
      { type: 'fader', id: 'c' },
      { type: 'fader', id: 'd' },
    ]);
    expect(readPanel(JSON.parse(JSON.stringify(EXAMPLE_ENERGY)))).toEqual(EXAMPLE_ENERGY);
    expect(readPanel(JSON.parse(JSON.stringify(EXAMPLE_SECTION)))).toEqual(EXAMPLE_SECTION);
  });

  it('a source the frontend doesn’t offer, or a control that can’t be driven, leaves it still, said in words', () => {
    const p = panel([
      { type: 'fader', id: 'a', drive: 'energy', bind: [{ kind: 'cc', number: 1 }] },
      { type: 'fader', id: 'b', drive: 'tempo', bind: [{ kind: 'cc', number: 2 }] },
      { type: 'keyboard', id: 'c', drive: 'energy' },
      { type: 'xy', id: 'd', drive: 'energy' },
    ]);
    const runtime = new PanelRuntime(p, { sources: [{ name: 'energy', range: [0, 1] }] });
    expect(runtime.panel.errors).toEqual([
      'b: nothing here drives “tempo”; it stays where it is.',
      'c: a keyboard can’t be driven by “energy”; it stays where it is.',
      'd: a xy can’t be driven by “energy”; it stays where it is.',
    ]);
    expect(runtime.panel.controls.map((c) => c.drive)).toEqual(['energy', undefined, undefined, undefined]);
    expect(runtime.drive('tempo', 1, 0)).toEqual([]);
    expect(runtime.drive('energy', 1, 0)).toEqual([{ data: [0xb0, 1, 127], time: 0 }]);
    expect([runtime.value('b').x, runtime.value('c').x, runtime.value('d').x]).toEqual([0, 0, 0]);
    // (an editor, which drives nothing, keeps the source as written and says nothing of it)
    expect(instantiate(p).errors).toEqual(['c: a keyboard can’t be driven by “energy”; it stays where it is.', 'd: a xy can’t be driven by “energy”; it stays where it is.']);
    expect(instantiate(p).controls[1]!.drive).toBe('tempo');
  });

  it('a source with no range to speak of, or a name given twice, is offered once or not at all', () => {
    const p = [{ type: 'fader', id: 'a', drive: 'e', bind: [{ kind: 'cc', number: 1 }] }] as const;
    for (const range of [
      [0, 0],
      [0, NaN],
      [Infinity, 1],
    ] as const)
      expect(driven(p, { sources: [{ name: 'e', range }] }).drive('e', 1, 0)).toEqual([]);
    const twice = driven(p, {
      sources: [
        { name: 'e', range: [0, 10] },
        { name: 'e', range: [0, 1] },
      ],
    });
    expect(twice.drive('e', 5, 0)).toEqual([{ data: [0xb0, 1, 64], time: 0 }]);
  });
});

describe('driving: every binding kind over its whole range', () => {
  for (const kind of BINDING_KINDS)
    it(`${kind}: each value 0 … ${MAX_VALUE[kind]} up and down, read back as sent, sent once, stamped with its time`, () => {
      const top = MAX_VALUE[kind];
      const options: DriveOptions = { sources: [{ name: 'level', range: [0, top] }], interval: 0 };
      const runtime = driven([faderOf(kind)], options);
      // a second runtime of the same panel is sent what the first sends: what it reads back is what went on the wire
      const reader = driven([faderOf(kind)], {});
      const sweep = [...Array.from({ length: top + 1 }, (_, v) => v), ...Array.from({ length: top }, (_, v) => top - 1 - v)];
      let on = false;
      sweep.forEach((v, i) => {
        const time = 10 + i / 100;
        const sent = runtime.drive('level', v, time);
        expect(sent.every((m) => m.time === time)).toBe(true);
        expect(runtime.value('f').x).toBeCloseTo(v / top, 12);
        if (kind === 'note') {
          // on while above 0, at the velocity it was struck with, once; off at 0
          const expected = v > 0 && !on ? [[0x92, 21, v]] : v === 0 && on ? [[0x82, 21, 0]] : [];
          on = v > 0;
          expect([v, sent.map((m) => m.data)]).toEqual([v, expected]);
          return;
        }
        expect([v, sent.length]).toEqual([v, kind === 'cc14' ? 2 : kind === 'nrpn' || kind === 'rpn' ? 4 : 1]);
        for (const m of sent) reader.receive(m.data);
        expect([v, Math.round(reader.value('f').x * top)]).toEqual([v, v]);
        expect(runtime.drive('level', v, time + 1)).toEqual([]);
      });
    });

  it('a binding’s range, upward, downward and offset, maps the source’s whole range onto it', () => {
    const runtime = driven(
      [
        { type: 'knob', id: 'a', drive: 's', bind: [{ kind: 'cc', number: 1, range: [20, 120] }] },
        { type: 'knob', id: 'b', drive: 's', bind: [{ kind: 'cc', number: 2, range: [127, 0] }] },
      ],
      { sources: [{ name: 's', range: [-1, 1] }], interval: 0 },
    );
    expect(runtime.drive('s', -1, 0).map((m) => m.data)).toEqual([
      [0xb0, 1, 20],
      [0xb0, 2, 127],
    ]);
    expect(runtime.drive('s', 0, 1).map((m) => m.data)).toEqual([
      [0xb0, 1, 70],
      [0xb0, 2, 64],
    ]);
    expect(runtime.drive('s', 1, 2).map((m) => m.data)).toEqual([
      [0xb0, 1, 120],
      [0xb0, 2, 0],
    ]);
    // (past the source's range is held to it; a value or a time that is no number moves nothing)
    expect(runtime.drive('s', 9, 3)).toEqual([]);
    expect(runtime.drive('s', NaN, 4)).toEqual([]);
    expect(runtime.drive('s', -1, NaN)).toEqual([]);
    expect(runtime.value('a').x).toBe(1);
  });

  it('a source running downward drives a control from 1 to 0', () => {
    const runtime = driven([faderOf('cc')], { sources: [{ name: 'level', range: [1, 0] }], interval: 0 });
    expect(runtime.drive('level', 1, 0).map((m) => m.data)).toEqual([[0xb2, 21, 0]]);
    expect(runtime.drive('level', 0, 1).map((m) => m.data)).toEqual([[0xb2, 21, 127]]);
  });
});

describe('a held hand wins', () => {
  it('while a finger holds a driven control, drives move nothing and send nothing; let go, it takes the next drive', () => {
    const runtime = driven([faderOf('cc'), { ...faderOf('cc'), id: 'g', bind: [{ kind: 'cc', number: 22 }] }], {
      sources: [{ name: 'level', range: [0, 1] }],
      interval: 0,
    });
    runtime.press('f');
    expect(runtime.move('f', { x: 0.25 })).toEqual([[0xb2, 21, 32]]);
    for (const [v, t] of [
      [1, 0],
      [0.5, 1],
      [0, 2],
    ])
      expect(runtime.drive('level', v, t).map((m) => m.data)).toEqual([[0xb0, 22, Math.round(v * 127)]]);
    expect(runtime.value('f').x).toBe(0.25);
    runtime.lift('f');
    expect(runtime.drive('level', 0.75, 3).map((m) => m.data)).toEqual([
      [0xb2, 21, 95],
      [0xb0, 22, 95],
    ]);
    expect(runtime.value('f').x).toBe(0.75);
  });
});

describe('the rate bound: one message per binding per interval', () => {
  it('a drive sooner than the interval moves the control and sends nothing; the next past it sends where the control is then', () => {
    const runtime = driven([faderOf('cc')], { sources: [{ name: 'level', range: [0, 127] }], interval: 0.125 });
    expect(runtime.drive('level', 10, 1).map((m) => m.data)).toEqual([[0xb2, 21, 10]]);
    expect(runtime.drive('level', 20, 1.05)).toEqual([]);
    expect(runtime.drive('level', 30, 1.1)).toEqual([]);
    expect(runtime.value('f').x).toBeCloseTo(30 / 127, 12);
    // a step's time summed in floating point is still one interval on
    expect(runtime.drive('level', 40, 1 + 0.125 - 1e-9)).toEqual([{ data: [0xb2, 21, 40], time: 1 + 0.125 - 1e-9 }]);
    // a drive that changes nothing on the wire doesn't use up the interval
    expect(runtime.drive('level', 40, 1.25)).toEqual([]);
    expect(runtime.drive('level', 41, 1.26)).toEqual([{ data: [0xb2, 21, 41], time: 1.26 }]);
    // a time earlier than the last (the transport started again) is no reason to wait
    expect(runtime.drive('level', 50, 0)).toEqual([{ data: [0xb2, 21, 50], time: 0 }]);
  });

  it('is kept per binding: two bindings of one control, and two controls, each have their own', () => {
    const runtime = driven(
      [
        {
          type: 'fader',
          id: 'f',
          drive: 'level',
          bind: [
            { kind: 'cc', number: 1 },
            { kind: 'cc', number: 2, range: [0, 1] },
          ],
        },
        { type: 'fader', id: 'g', drive: 'level', bind: [{ kind: 'cc', number: 3 }] },
      ],
      { sources: [{ name: 'level', range: [0, 1] }], interval: 1 },
    );
    expect(runtime.drive('level', 0.2, 0).map((m) => m.data)).toEqual([
      [0xb0, 1, 25],
      [0xb0, 2, 0],
      [0xb0, 3, 25],
    ]);
    // past the interval cc 1 and cc 3 send, and cc 2, unchanged on the wire, sends nothing and keeps its time from 0
    expect(runtime.drive('level', 0.3, 1).map((m) => m.data)).toEqual([
      [0xb0, 1, 38],
      [0xb0, 3, 38],
    ]);
    // so half an interval later cc 2 sends its change, while cc 1 and cc 3 wait
    expect(runtime.drive('level', 0.6, 1.5).map((m) => m.data)).toEqual([[0xb0, 2, 1]]);
  });

  it('bounds no touch, and is a sixteenth at 120 bpm when the frontend gives none', () => {
    expect(DRIVE_INTERVAL).toBe(0.125);
    const runtime = driven([faderOf('cc')], { sources: [{ name: 'level', range: [0, 127] }] });
    expect(runtime.drive('level', 1, 0)).toHaveLength(1);
    expect(runtime.drive('level', 2, 0.124)).toEqual([]);
    expect(runtime.drive('level', 3, 0.125)).toHaveLength(1);
    expect(runtime.move('f', { x: 0 })).toEqual([[0xb2, 21, 0]]);
    expect(runtime.move('f', { x: 1 })).toEqual([[0xb2, 21, 127]]);
    for (const interval of [-1, NaN]) {
      const bad = driven([faderOf('cc')], { sources: [{ name: 'level', range: [0, 127] }], interval });
      bad.drive('level', 1, 0);
      expect(bad.drive('level', 2, 0.1)).toEqual([]);
    }
  });
});

describe('a cue: a driven control at a value', () => {
  it('is on while the source, rounded, is at its value, sending each binding at its 1 as it arrives, and nothing as it leaves', () => {
    const runtime = driven(
      [
        { type: 'button', id: 'a', drive: 's', at: 2, bind: [{ kind: 'program', range: [0, 7] }] },
        { type: 'button', id: 'b', drive: 's', at: 3, bind: [{ kind: 'program', range: [0, 9] }] },
      ],
      { sources: [{ name: 's', range: [0, 10] }], interval: 0 },
    );
    expect(runtime.drive('s', 0, 0)).toEqual([]);
    expect(runtime.drive('s', 2.4, 1)).toEqual([{ data: [0xc0, 7], time: 1 }]);
    expect(runtime.drive('s', 1.6, 2)).toEqual([]);
    expect(runtime.drive('s', 3, 3).map((m) => m.data)).toEqual([[0xc0, 9]]);
    expect([runtime.value('a').x, runtime.value('b').x]).toEqual([0, 1]);
    // back to a cue whose program the wire has had since: it sends it again, since another cue took the wire between
    expect(runtime.drive('s', 2, 4).map((m) => m.data)).toEqual([[0xc0, 7]]);
  });

  it('a note bound to a cue is struck as it arrives and released as it leaves', () => {
    const runtime = driven([{ type: 'button', id: 'a', drive: 's', at: 1, bind: [{ kind: 'note', number: 36, channel: 10 }] }], {
      sources: [{ name: 's', range: [0, 4] }],
      interval: 0,
    });
    expect(runtime.drive('s', 1, 0).map((m) => m.data)).toEqual([[0x99, 36, 127]]);
    expect(runtime.drive('s', 1, 1)).toEqual([]);
    expect(runtime.drive('s', 2, 2).map((m) => m.data)).toEqual([[0x89, 36, 0]]);
  });

  it('is held by a hand and bounded by the interval as any driven control; arriving within the interval, it sends at the next drive past it', () => {
    const runtime = driven([{ type: 'button', id: 'a', drive: 's', at: 1, bind: [{ kind: 'program', range: [0, 5] }] }], {
      sources: [{ name: 's', range: [0, 4] }],
      interval: 1,
    });
    expect(runtime.drive('s', 1, 0).map((m) => m.data)).toEqual([[0xc0, 5]]);
    expect(runtime.drive('s', 0, 0.2)).toEqual([]);
    expect(runtime.drive('s', 1, 0.4)).toEqual([]);
    expect(runtime.drive('s', 1, 1).map((m) => m.data)).toEqual([[0xc0, 5]]);
    runtime.press('a');
    expect(runtime.drive('s', 0, 3)).toEqual([]);
    expect(runtime.value('a').x).toBe(1);
  });
});

describe('the two guides it ships', () => {
  it('energy: a fader on CC 74, each step of a bar’s glide from 0 to 1 sent as its value', () => {
    const runtime = new PanelRuntime(EXAMPLE_ENERGY, { sources: [{ name: 'energy', range: [0, 1] }], interval: 0 });
    const sent = Array.from({ length: 128 }, (_, k) => runtime.drive('energy', k / 127, k * 0.01));
    expect(sent).toEqual(Array.from({ length: 128 }, (_, k) => [{ data: [0xb0, 74, k], time: k * 0.01 }]));
    expect(runtime.panel.errors).toEqual([]);
  });

  it('section cue: twelve cues, each kind its program from the table, through the repeat’s overrides', () => {
    const runtime = new PanelRuntime(EXAMPLE_SECTION, { sources: [{ name: 'section', range: [0, 11] }] });
    expect(runtime.panel.errors).toEqual([]);
    expect(runtime.panel.controls.map((c) => [c.key, c.at, c.bindings[0]!.hi])).toEqual(SECTION_PROGRAMS.map((p, kind) => [`kinds[${kind}]/cue`, kind, p]));
    for (let kind = 0; kind < 12; kind++) expect(runtime.drive('section', kind, kind * 4)).toEqual([{ data: [0xc0, SECTION_PROGRAMS[kind]], time: kind * 4 }]);
    expect(runtime.drive('section', 11, 60)).toEqual([]);
  });

  it('section cue: from every kind to every other, exactly the one program change of the kind arrived at', () => {
    let time = 0;
    for (let from = 0; from < 12; from++)
      for (let to = 0; to < 12; to++) {
        if (from === to) continue;
        const runtime = new PanelRuntime(EXAMPLE_SECTION, { sources: [{ name: 'section', range: [0, 11] }] });
        runtime.drive('section', from, (time += 1));
        expect([from, to, runtime.drive('section', to, (time += 1)).map((m) => m.data)]).toEqual([from, to, [[0xc0, SECTION_PROGRAMS[to]]]]);
      }
  });
});

describe('PanelRack drives every panel active', () => {
  it('hands each runtime the sources and the interval, and gives back what each sends by panel, with the time', () => {
    const library: PanelLibrary = withPanel(withPanel({ version: 1, panels: [EXAMPLE_MIXER] }, EXAMPLE_ENERGY), EXAMPLE_SECTION);
    const rack = new PanelRack({
      sources: [
        { name: 'energy', range: [0, 1] },
        { name: 'section', range: [0, 11] },
      ],
      interval: 0,
    });
    rack.sync(['mixer', 'energy', 'section'], library);
    expect(rack.drive('energy', 1, 2)).toEqual([{ panel: 'energy', data: [0xb0, 74, 127], time: 2 }]);
    expect(rack.drive('section', 7, 2)).toEqual([{ panel: 'section', data: [0xc0, 9], time: 2 }]);
    expect(rack.drive('bar', 3, 2)).toEqual([]);
  });
});
