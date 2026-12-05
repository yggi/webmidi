// The rows a frontend hands the patch matrix (docs/proposals/patchbay.md): webmidi doesn't know what a voice is.

import type { PortOption } from '../core/port';
import { ANY_INPUT, inputRow, type PlaysChoice, type Routes } from '../core/setups';

/**
 * A row of the matrix. `voice` and `kit` send on a channel; a `member` of a kit shows the note each output's drum map
 * sends it as, where its kit is routed; an `empty` row (a seat no part sits in) is hidden until asked for; an `input`
 * is one of the inputs plugged in, a `panel` one of the setup's active control panels (decision 007), and a `bridge` one
 * of the bridges the setup takes (decision 013); the matrix adds the last two itself.
 */
export interface MatrixRow {
  readonly id: string;
  readonly label: string;
  /** A word after the label: a seat's part. */
  readonly sub?: string;
  readonly kind: 'voice' | 'kit' | 'member' | 'empty' | 'input' | 'panel' | 'bridge';
  /** A member's General MIDI note. */
  readonly note?: number;
  /** A rule drawn above it: the first of a group (the kit, the inputs). */
  readonly group?: boolean;
  /** What part it is (`'lead'`, `'drums'`), for an input that plays it to find it again elsewhere, and for a preset. */
  readonly role?: string;
  /**
   * Whether an input can play it (offered in an input's Plays choice): by default a voice or a kit can. A frontend
   * that plays along on some parts alone says so (Jambot's bass, pad and stab, its keys' row: false).
   */
  readonly playable?: boolean;
  /**
   * Whether the built-in (this device's own sound, `BUILT_IN`) can play it: by default a voice or a kit can. A row
   * heard here through another (Jambot's keys, through the part they play) says false, and its crossing is a dash.
   */
  readonly builtIn?: boolean;
}

/**
 * The inputs' rows, after the frontend's: each input plugged in, then each one the routes still send from, or that has
 * a choice of what it plays, that isn't (said so), then every input (`ANY_INPUT`) when the routes send from it or it
 * has a choice.
 *
 * Inputs plugged in under one name are one row, said so ("2 ports"): the book keeps an input by its name, so they are
 * routed and heard alike, and Android names a device's every port after the device. Two rows with one id would also
 * break a keyed list, and with it the page.
 */
export function inputRows(plugged: readonly PortOption[], routes: Routes, plays: Readonly<Record<string, PlaysChoice>> = {}): MatrixRow[] {
  const rows: MatrixRow[] = [];
  for (const p of plugged) {
    const id = inputRow(p);
    const shared = plugged.filter((q) => inputRow(q) === id).length;
    if (!rows.some((r) => r.id === id)) rows.push({ id, label: p.name || p.id, kind: 'input', ...(shared > 1 ? { sub: `${shared} ports` } : {}) });
  }
  const kept = [...Object.entries(routes).flatMap(([id, crossings]) => (Object.keys(crossings).length ? [id] : [])), ...Object.keys(plays)];
  for (const id of kept) {
    if (!id.startsWith('in:') || id === ANY_INPUT || rows.some((r) => r.id === id)) continue;
    rows.push({ id, label: id.slice(3), sub: 'not plugged in', kind: 'input' });
  }
  if (Object.keys(routes[ANY_INPUT] ?? {}).length || Object.hasOwn(plays, ANY_INPUT)) rows.push({ id: ANY_INPUT, label: 'All inputs', kind: 'input' });
  return rows.map((r, i) => (i === 0 ? { ...r, group: true } : r));
}
