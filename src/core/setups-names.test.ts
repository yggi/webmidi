import { describe, expect, it } from 'vitest';
import type { NamedControl } from './named';
import { readNamedControls } from './named';
import { addOutput, chooseDevice, controlIndexOf, controlsOf, exportSetup, importSetup, newBook, readBook, withControl, withoutControl, withProfile } from './setups';

const CIRCUIT = { id: 'o-circuit', name: 'Circuit Tracks' };
const filter: NamedControl = { name: 'Filter', part: 'Synth 1', channel: 1, kind: 'cc', number: 74, source: 'driver' };
const mine: NamedControl = { name: 'My cutoff', channel: 1, kind: 'cc', number: 74, source: 'learned' };
const reverb: NamedControl = { name: 'Reverb send', part: 'Project', channel: 16, kind: 'nrpn', number: 3, source: 'driver', values: ['off'] };

describe('named controls in a setup book (decision 017)', () => {
  it('are optional: a profile without them is written as before', () => {
    const book = withProfile(newBook(), 'Circuit Tracks', { bend: 12 });
    expect(book.devices['Circuit Tracks']).toEqual({ drums: {}, bend: 12, mpe: null, latency: 0 });
    expect(JSON.stringify(book)).not.toContain('controls');
  });
  it('are kept on a device, named, renamed and let go; a learned name labels before a driver’s', () => {
    let book = withControl(withControl(withControl(newBook(), 'Circuit Tracks', filter), 'Circuit Tracks', reverb), 'Circuit Tracks', mine);
    expect(controlsOf(book, 'Circuit Tracks')).toHaveLength(3);
    expect(controlIndexOf(book, 'Circuit Tracks').get('1:cc:74')?.name).toBe('My cutoff');
    book = withControl(book, 'Circuit Tracks', { ...mine, name: 'Brightness' });
    expect(controlsOf(book, 'Circuit Tracks').map((c) => c.name)).toEqual(['Filter', 'Reverb send', 'Brightness']);
    book = withoutControl(book, 'Circuit Tracks', mine, 'learned');
    expect(controlIndexOf(book, 'Circuit Tracks').get('1:cc:74')?.name).toBe('Filter');
    book = withoutControl(withoutControl(book, 'Circuit Tracks', filter), 'Circuit Tracks', reverb);
    expect(book.devices['Circuit Tracks']).not.toHaveProperty('controls');
    expect(controlsOf(book, 'EP-133')).toEqual([]);
  });
  it('keep a device’s other settings when named, and its names when they change', () => {
    let book = withProfile(newBook(), 'Circuit Tracks', { latency: 12 });
    book = withControl(book, 'Circuit Tracks', filter);
    book = withProfile(book, 'Circuit Tracks', { bend: 24 });
    expect(book.devices['Circuit Tracks']).toMatchObject({ latency: 12, bend: 24, controls: [filter] });
  });
  it('go through the book and a setup’s file, and come in where the book has no profile', () => {
    let book = addOutput(newBook()).book;
    book = chooseDevice(book, 'o1', CIRCUIT);
    book = withControl(book, 'Circuit Tracks', reverb);
    expect(readBook(JSON.parse(JSON.stringify(book))).devices['Circuit Tracks']?.controls).toEqual([reverb]);
    const text = exportSetup(book);
    expect(JSON.parse(text).version).toBe(2);
    const other = importSetup(newBook(), text);
    expect(typeof other === 'string' ? other : controlsOf(other, 'Circuit Tracks')).toEqual([reverb]);
  });
  it('are never the defaults’: a device without its own profile has none', () => {
    const book = readBook({ ...JSON.parse(JSON.stringify(newBook())), defaults: { bend: 2, controls: [filter] } });
    expect(controlsOf(book, 'Circuit Tracks')).toEqual([]);
    expect(withProfile(book, 'Circuit Tracks', { bend: 3 }).devices['Circuit Tracks']).not.toHaveProperty('controls');
  });
  it('are read field by field, junk dropped, one per address and source', () => {
    expect(
      readNamedControls([
        filter,
        { ...filter, name: 'Again' },
        { name: 'No channel', kind: 'cc', number: 1 },
        { name: 'Bad kind', channel: 1, kind: 'sysex' },
        { name: 'Too far', channel: 1, kind: 'cc', number: 128 },
        { name: 'NRPN', channel: 2, kind: 'nrpn', number: 16383 },
        { name: 'Program', channel: 3, kind: 'program', number: 9 },
        { name: '  ', channel: 1, kind: 'note', number: 1 },
        'junk',
      ]),
    ).toEqual([filter, { name: 'NRPN', channel: 2, kind: 'nrpn', number: 16383, source: 'learned' }, { name: 'Program', channel: 3, kind: 'program', source: 'learned' }]);
    expect(readNamedControls(null)).toEqual([]);
  });
});
