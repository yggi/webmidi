# Agents

webmidi is the family's MIDI layer, `@yggi/webmidi`: messages in, ports, the clock offset, notes and the clock out, named controls, the patchbay. Its frontends ([Cell studio](https://github.com/yggi/cell-studio), [Jambot](https://github.com/yggi/jambot), [cell-universe](https://github.com/yggi/cell-universe), later [KO-Multitool](https://github.com/yggi/KO-Multitool)) each consume a tag. **Start with [docs/MEMORY.md](docs/MEMORY.md)**; [docs/INDEX.md](docs/INDEX.md) lists every page; the family and its rules: [yggi/music-commons](https://github.com/yggi/music-commons).

## Layers

Three subpath exports, the lower never importing the higher:

- **`core`** (`src/core/`): pure. No DOM, no Web MIDI, no timers: ports and clocks come in as interfaces (`MidiPort`, `PortAccess`, `OutputClock`); the only host global is `performance` (`src/core/host.d.ts`). `src/core/panels/` is core too, exported as `@yggi/webmidi/panels` (decision 005).
- **`web`** (`src/web/`): the Web MIDI adapter (access with SysEx, permission, ports, listening, a SysEx transport). The browser's types, nothing of Node's; it imports core and no package: a device's protocol (ep133-sysex's `Transport`) is met by its shape.
- **`ui`** (`src/ui/`): the patchbay's Svelte 5 components, shipped as source, Svelte a peer; may import core, web and packages; browser types (`tsconfig.ui.json`, svelte-check), declarations by svelte2tsx (`tools/ui-types.mjs`). `src/ui/panels/` is exported as `@yggi/webmidi/ui/panels`.

Beside them: **`testing`** (`src/testing/`), the fake Web MIDI for frontends' tests and ours, web-gated, imported by tests only; **`site/`**, the standalone patchbay page (`npm run site`), not in the package, web-gated.

**Nothing here imports `@yggi/cells` or a frontend, and cells never imports webmidi.** The language keeps MIDI files and *when* its clock ticks; webmidi takes the wire. A frontend hands core its events: a note as `OutNote`, the clock as its ticks' times.

## Tools

- `npm run verify`: what a push needs: `check` (purity, web gate, typecheck), `lint`, `format:check`, `knip`, the tests; a checkout with no `node_modules` is installed first. The pre-push hook (`.githooks/pre-push`, set by the first verify and the session-start hook, never a `prepare` script) runs it, blocks a failing push or one missing an untracked file verify sees (log: `webmidi-verify-failed.log` in the git directory), and stamps a passing tree with its test count so the push of that tree from any worktree skips the rerun. Never `--no-verify`. A markdown-only branch runs `npm run verify:docs` instead (`tools/docs-only.sh`), unstamped. A conflict marker in a tracked file fails both.
- `npm run types`: rewrites `types/` from `src/` (a test fails when stale); run it with any change to an exported signature.
- Skills (`.claude/skills/`): `land` (a pull request squash-merged on the owner's word, then its issues: closed, epic ticked, follow-ups filed; no deploy).
- One file while iterating: `npx vitest run src/core/out.test.ts`.

## Rules

Enforced (a failing check says so):
- **Pure.** `src/core/` typechecks with no host types (`tsconfig.pure.json`); `src/web/` with the browser's and not Node's (`tsconfig.web.json`).
- **Layered.** `tools/layering.ts`: nothing imports the language or a frontend; `core`, `web` and `testing` import no package and nothing above or beside them; only a test imports a fake; a relative import never leaves `src/`.
- The hub's `midi-rx` vectors run against core's parser (`src/contracts.test.ts`), each passing or recorded with its reason.
- `docs/INDEX.md` lists every page, relative links resolve, every decision is in `docs/MEMORY.md`; this file and `docs/MEMORY.md` stay under 16 KB (`tools/reading-list.ts`).
- Prettier owns whitespace; ESLint has no errors; knip finds nothing unused.

Judgment (nothing checks these; you do):
- **The wire is what is shared.** A change to what goes out (a byte, a timestamp, an order) changes every frontend's hardware: say so in the pull request and in [CHANGELOG.md](CHANGELOG.md), and keep the tests' expected bytes unless the change is the point.
- **A release is a tag.** Frontends depend on `github:yggi/webmidi#vX.Y.Z`, never a branch, and read the changelog before moving it: a change a frontend would notice adds a file to `changes/`, one that breaks a frontend's code names its migration; that is a minor version before 1.0.
- A decision with a rationale gets `docs/decisions/NNN-slug.md` and a line in `docs/MEMORY.md`.
- Code lifted from a sibling says where from in its first comment (`Lifted from yggi/<repo> <path> @ <commit>`); a JSON file in a `lifted` field where it can take one, else in the commit that adds it.

## Working

- Work on the session's branch; never push to `main`; **agents don't merge**. A pull request from the template (`Closes #n`, or `Part of #n`; what and why, the commit verified, follow-ups), a draft while it moves.
- **Just do:** typos, nits, a local rename, an added test, a check you broke. **Do and say:** a fix beside your change that it needs. **File an issue:** anything out of scope. **Stop and recommend:** a change to the wire, a `midi-rx` vector core would stop meeting, a change to layering or purity, anything that could break a frontend at its next pin, a scope far beyond the issue, anything irreversible or outward-facing (a tag). Lifted from yggi/cells AGENTS.md @ 41ef16b.
- An issue meant for an agent states each bound as a number, or says "choose it and name it".
- A tool's module and test live side by side in `tools/`; the package's tests beside its code in `src/`.
- **CI is a witness, not the gate:** one job, only on pull requests out of draft. The gate is `npm run verify` before the push; say which commit you verified.
