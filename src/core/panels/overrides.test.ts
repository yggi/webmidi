// An override's numbers (decision 014): one instance of a repeated group setting any number of a control among its
// children, a value read in the instance's scope, kept by `readPanel`, carried through edits, said where it can't hold.
import { describe, expect, it } from 'vitest';
import { setOverride } from './edit';
import { instantiate } from './instantiate';
import { MAX_OVERRIDE_FIELDS, readPanel, type Group, type Panel } from './model';
import { renameParam } from './templates';

/** A group repeated over `i` 1 … 8 holding one knob (two bindings), its override for each `i` setting every number a path names. */
function table(): Panel {
  const overrides = Object.fromEntries(
    Array.from({ length: 8 }, (_, k) => {
      const i = k + 1;
      return [
        String(i),
        {
          fields: {
            'k.value': i / 10,
            'k.low': 30 + i,
            'k.high': 'i + 90',
            'k.at': i * 3,
            'k.bind[0].number': 'i * 2',
            'k.bind[0].channel': 17 - i,
            'k.bind[0].range[0]': i,
            'k.bind[1].range[1]': 100 + i,
          },
        },
      ];
    }),
  );
  return {
    id: 'p',
    name: 'P',
    children: [
      {
        group: 'g',
        repeat: { name: 'i', from: 1, to: 8 },
        overrides,
        children: [
          {
            type: 'knob',
            id: 'k',
            drive: 's',
            at: 0,
            bind: [
              { kind: 'cc', number: 1 },
              { kind: 'program', range: [5, 6] },
            ],
          },
        ],
      },
    ],
  };
}

describe('an override’s numbers', () => {
  it('set each number a path names, for every value of the repeat, read in the instance’s scope', () => {
    const made = instantiate(table());
    expect(made.errors).toEqual([]);
    expect(made.controls.map((c) => [c.key, c.value, c.at, c.bindings.map((b) => [b.channel, b.number, b.lo, b.hi])])).toEqual(
      Array.from({ length: 8 }, (_, k) => {
        const i = k + 1;
        return [
          `g[${i}]/k`,
          i / 10,
          i * 3,
          [
            [16 - i, i * 2, i, 127],
            [0, 0, 5, 100 + i],
          ],
        ];
      }),
    );
  });

  it('reach a template’s control too, taking the instance’s parameter where the template can’t see it', () => {
    const panel: Panel = {
      id: 'p',
      name: 'P',
      templates: { t: { params: ['c'], children: [{ type: 'fader', id: 'f', bind: [{ kind: 'cc', number: 'c' }] }] } },
      children: [{ group: 'g', repeat: { name: 'i', from: 1, to: 3 }, use: 't', with: { c: 10 }, overrides: { '2': { fields: { 'f.bind[0].number': 'i * 20' } } } }],
    };
    expect(instantiate(panel).controls.map((c) => c.bindings[0]!.number)).toEqual([10, 40, 10]);
  });

  it('are said, and left out, where they can’t hold: no such control, no such binding, a value past 0 … 1', () => {
    const panel: Panel = {
      id: 'p',
      name: 'P',
      children: [
        {
          group: 'g',
          repeat: { name: 'i', from: 1, to: 3 },
          overrides: { '1': { fields: { 'x.value': 1 } }, '2': { fields: { 'k.bind[3].number': 4 } }, '3': { fields: { 'k.value': 2 } } },
          children: [{ type: 'knob', id: 'k', value: 0.5, bind: [{ kind: 'cc', number: 1 }] }],
        },
      ],
    };
    const made = instantiate(panel);
    expect(made.errors).toEqual([
      'g[1]: the override names “x”, which isn’t one of its controls; it is left out.',
      'g[2]/k: k.bind[3].number: “k” has no binding 3. The override is left out.',
      'g[3]/k: k.value: 2 is no value (0 to 1). The override is left out.',
    ]);
    expect(made.controls.map((c) => [c.value, c.bindings[0]!.number])).toEqual([
      [0.5, 1],
      [0.5, 1],
      [0.5, 1],
    ]);
  });

  it('are kept by readPanel by their paths, junk dropped, at most 64 to an override; an override of numbers alone is kept', () => {
    expect(readPanel(JSON.parse(JSON.stringify(table())))).toEqual(table());
    const many = Object.fromEntries(Array.from({ length: MAX_OVERRIDE_FIELDS + 5 }, (_, n) => [`c${n}.value`, 0]));
    const raw = {
      id: 'p',
      children: [
        {
          group: 'g',
          repeat: { name: 'i', from: 1, to: 4 },
          overrides: {
            '1': { fields: { 'k.value': 0.5, 'k.label': 3, 'k.bind[0].kind': 1, 'k.bind[0].range[2]': 1, 'k value': 1, 'k.low': 'x'.repeat(201), 'k.high': null } },
            '2': { fields: many },
            '3': { fields: { 'k.bad': 1 } },
            '4': { label: 'Four', fields: 'no' },
          },
          children: [{ type: 'knob', id: 'k' }],
        },
      ],
    };
    const read = (readPanel(raw)!.children[0] as Group).overrides!;
    expect(read['1']).toEqual({ fields: { 'k.value': 0.5 } });
    expect(Object.keys(read['2']!.fields!)).toHaveLength(MAX_OVERRIDE_FIELDS);
    expect([read['3'], read['4']]).toEqual([undefined, { label: 'Four' }]);
  });

  it('stay when the instance’s label is set or cleared in the editor', () => {
    const path = { at: [0] };
    const named = setOverride(table(), path, 3, 'Three');
    expect((named.children[0] as Group).overrides!['3']).toEqual({ label: 'Three', fields: (table().children[0] as Group).overrides!['3']!.fields });
    expect((setOverride(named, path, 3, '').children[0] as Group).overrides!['3']).toEqual((table().children[0] as Group).overrides!['3']);
  });

  it('follow a renamed parameter, as every expression does, and so does a cue’s value', () => {
    const panel: Panel = {
      id: 'p',
      name: 'P',
      templates: {
        t: {
          params: ['c'],
          children: [
            {
              group: 'in',
              repeat: { name: 'j', from: 1, to: 2 },
              overrides: { '1': { fields: { 'f.bind[0].number': 'c + j' } } },
              children: [{ type: 'fader', id: 'f', drive: 's', at: 'c', bind: [{ kind: 'cc', number: 'c' }] }],
            },
          ],
        },
      },
      children: [{ group: 'g', use: 't', with: { c: 10 } }],
    };
    const renamed = renameParam(panel, 't', 'c', 'base');
    const inner = renamed.templates!.t!.children[0] as Group;
    expect([inner.overrides!['1']!.fields, (inner.children![0] as { at?: unknown }).at]).toEqual([{ 'f.bind[0].number': 'base + j' }, 'base']);
    expect(instantiate(renamed).controls.map((c) => [c.at, c.bindings[0]!.number])).toEqual([
      [10, 11],
      [10, 10],
    ]);
  });
});
