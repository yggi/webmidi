import { describe, expect, it } from 'vitest';
import { parameterMessages } from './messages';
import { addressOf, addressOfMessage, addressText, describeMessage, indexControls, isStream, Learner, noteName, sysexMaker, type NamedControl } from './named';

describe('a message in words', () => {
  it('tells channel messages on the channels a manual counts', () => {
    expect(describeMessage([0x90, 60, 100])).toEqual({ kind: 'note-on', channel: 1, number: 60, value: 100, text: 'Note on C4 (60) velocity 100' });
    expect(describeMessage([0x99, 36, 0])).toMatchObject({ kind: 'note-off', channel: 10, number: 36 });
    expect(describeMessage([0xb1, 74, 12])).toMatchObject({ kind: 'cc', channel: 2, number: 74, value: 12, text: 'CC 74 = 12' });
    expect(describeMessage([0xcf, 0])).toMatchObject({ kind: 'program', channel: 16, number: 0, text: 'Program 1' });
    expect(describeMessage([0xe0, 0, 64]).text).toBe('Bend +0');
    expect(describeMessage([0xe0, 0, 0]).text).toBe('Bend -8192');
  });
  it('tells system messages by name, a SysEx by its maker', () => {
    expect(describeMessage([0xf8])).toEqual({ kind: 'clock', text: 'Clock' });
    expect(describeMessage([0xfe]).text).toBe('Active sensing');
    expect(describeMessage([0xf2, 0x10, 0x01])).toMatchObject({ kind: 'song-position', value: 144 });
    expect(describeMessage([0xf0, 0x00, 0x20, 0x29, 0x01, 0xf7])).toMatchObject({ kind: 'sysex', maker: 'Novation', text: 'SysEx Novation, 6 bytes' });
    expect(sysexMaker([0xf0, 0x00, 0x20, 0x76, 0xf7])).toBe('Teenage Engineering');
    expect(sysexMaker([0xf0, 0x7e, 0x7f, 0x06, 0x01, 0xf7])).toBe('Universal non-real-time');
    expect(describeMessage([0xf0, 0x00, 0x01, 0x02, 0xf7]).text).toBe('SysEx of an unknown maker, 5 bytes');
    expect(describeMessage([0xf4]).kind).toBe('unknown');
    expect(isStream('clock') && isStream('active-sensing') && !isStream('start')).toBe(true);
  });
  it('names notes with 60 as C4', () => {
    expect([noteName(0), noteName(36), noteName(61), noteName(127)]).toEqual(['C-1', 'C2', 'C#4', 'G9']);
  });
});

describe('named controls', () => {
  const driver: NamedControl[] = [
    { name: 'Filter', part: 'Synth 1', channel: 1, kind: 'cc', number: 74, source: 'driver' },
    { name: 'Reverb send', part: 'Project', channel: 16, kind: 'nrpn', number: (0 << 7) | 3, source: 'driver' },
  ];
  it('are found by a message’s address, a parameter’s too', () => {
    const index = indexControls(driver);
    expect(index.get(addressOf(addressOfMessage({ type: 'control_change', channel: 0, code: 74, value: 1 })!))?.name).toBe('Filter');
    expect(index.get(addressOf(addressOfMessage({ type: 'nrpn', channel: 15, parameter: 3, value: 100 })!))?.name).toBe('Reverb send');
    expect(addressOfMessage({ type: 'poly_aftertouch', channel: 0, note: 1, pressure: 2 })).toBeUndefined();
  });
  it('take a learned name over a driver’s, whatever the order', () => {
    const mine: NamedControl = { name: 'My cutoff', channel: 1, kind: 'cc', number: 74, source: 'learned' };
    expect(indexControls([mine, ...driver]).get('1:cc:74')?.name).toBe('My cutoff');
    expect(indexControls([...driver, mine]).get('1:cc:74')?.name).toBe('My cutoff');
    expect(indexControls([...driver, mine], ['learned', 'driver']).get('1:cc:74')?.name).toBe('Filter');
  });
  it('say where they are in words', () => {
    expect(addressText({ channel: 1, kind: 'cc', number: 74 })).toBe('CH 1 · CC 74');
    expect(addressText({ channel: 16, kind: 'nrpn', number: (2 << 7) | 5 })).toBe('CH 16 · NRPN 2:5');
    expect(addressText({ channel: 3, kind: 'program' })).toBe('CH 3 · program');
    expect(addressOf({ channel: 3, kind: 'program', number: 9 })).toBe('3:program:');
  });
});

describe('the learner', () => {
  it('folds a knob into one CC with its range, an NRPN into one NRPN, the latest first', () => {
    const l = new Learner();
    for (const v of [10, 40, 20]) l.take([0xb0, 74, v], 'A');
    for (const m of parameterMessages({ type: 'nrpn', channel: 15, parameter: (2 << 7) | 5, value: 100 << 7 })) l.take(m, 'A');
    l.take([0x90, 60, 90], 'A');
    l.take([0x80, 60, 0], 'A');
    l.take([0xf8], 'A');
    const heard = l.heard();
    expect(heard.map((h) => h.kind)).toEqual(['note', 'nrpn', 'cc']);
    // its data entry's MSB and LSB each complete the parameter, as `ParameterReader` reads them: two, in one row
    expect(heard[1]).toMatchObject({ channel: 16, number: (2 << 7) | 5, last: 100 << 7, count: 2 });
    expect(heard[2]).toEqual({ channel: 1, kind: 'cc', number: 74, count: 3, low: 10, high: 40, last: 20, port: 'A' });
  });
  it('keeps one row per port and address, and the bend, pressure and program changes', () => {
    const l = new Learner();
    l.take([0xb0, 1, 5], 'A');
    l.take([0xb0, 1, 6], 'B');
    l.take([0xe1, 0, 64]);
    l.take([0xd1, 30]);
    l.take([0xc2, 4]);
    expect(l.heard().map((h) => `${h.port ?? '-'} ${addressText(h)} ${h.last}`)).toEqual([
      '- CH 3 · program 4',
      '- CH 2 · pressure 30',
      '- CH 2 · bend 8192',
      'B CH 1 · CC 1 6',
      'A CH 1 · CC 1 5',
    ]);
    l.clear();
    expect(l.heard()).toEqual([]);
  });
});

describe('the kinds', () => {
  it('are the panels’ binding kinds, spelled apart so no import goes round', async () => {
    const { BINDING_KINDS } = await import('./panels/model');
    const { CONTROL_KINDS } = await import('./named');
    expect([...CONTROL_KINDS]).toEqual([...BINDING_KINDS]);
  });
});
