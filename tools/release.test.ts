import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { disagreements, readRecord, recordOf } from './release';

describe('a release’s record', () => {
  it('agrees: package.json, the changelog’s latest release and the README’s pin', () => {
    expect(disagreements(readRecord(fileURLToPath(new URL('..', import.meta.url))))).toEqual([]);
  });
  it('says what disagrees', () => {
    const r = recordOf('{"version":"0.18.0"}', '## Unreleased\n\n## v0.17.0 — 2026-12-06\n', '"@yggi/webmidi": "github:yggi/webmidi#v0.17.0"');
    expect(disagreements(r)).toEqual(["CHANGELOG.md's latest release is 0.17.0, package.json says 0.18.0", 'the README pins v0.17.0, package.json says 0.18.0']);
  });
});
