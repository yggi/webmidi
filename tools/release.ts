/**
 * A release's record: the version `package.json` says, the latest version `CHANGELOG.md` gathers and the tag the README
 * tells a frontend to pin are one, so a tag cut from main carries its own version. v0.16.0 and v0.17.0 were tagged
 * before their release commit (yggi/webmidi#105); a release is a pull request that runs
 * `npm run changelog -- gather vX.Y.Z` and moves these, merged before the owner tags it.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface Record {
  readonly version: string;
  readonly changelog: string | undefined;
  readonly readme: string | undefined;
}

/** The three places a version is written, read from the files' text. */
export function recordOf(packageJson: string, changelog: string, readme: string): Record {
  return {
    version: (JSON.parse(packageJson) as { version: string }).version,
    changelog: /^## v(\d+\.\d+\.\d+)\b/m.exec(changelog)?.[1],
    readme: /github:yggi\/webmidi#v(\d+\.\d+\.\d+)/.exec(readme)?.[1],
  };
}

/** What disagrees, in words; none when the three agree. */
export function disagreements(r: Record): string[] {
  const found: string[] = [];
  if (r.changelog !== r.version) found.push(`CHANGELOG.md's latest release is ${r.changelog ?? 'missing'}, package.json says ${r.version}`);
  if (r.readme !== r.version) found.push(`the README pins v${r.readme ?? '?'}, package.json says ${r.version}`);
  return found;
}

export const readRecord = (root: string): Record =>
  recordOf(readFileSync(join(root, 'package.json'), 'utf8'), readFileSync(join(root, 'CHANGELOG.md'), 'utf8'), readFileSync(join(root, 'README.md'), 'utf8'));
