# Memory

Entrypoint for humans and agents: slow-change knowledge and pointers into the code. Every page: [INDEX.md](INDEX.md).

## The project

The family's MIDI layer, `@yggi/webmidi`, public, MIT, lifted out of Cell studio (`3813fbb`, itself from Jambot's `8cdb6b8`): inventory [yggi/cells#63](https://github.com/yggi/cells/issues/63), the frontends' moves epic [#3](https://github.com/yggi/webmidi/issues/3), the why [decision 001](decisions/001-a-midi-layer-of-its-own.md).
Frontends: Cell studio, Jambot, cell-universe, then KO-Multitool. The language, [yggi/cells](https://github.com/yggi/cells), is a sibling, not a dependency: it keeps MIDI files and its clock's ticks; webmidi the wire.

## The family

The hub, [yggi/music-commons](https://github.com/yggi/music-commons), holds the contracts. Core runs `midi-rx` version 1 (`src/contracts.test.ts`): 12 vectors pass, 5 are outside core's layer; bend and transport are checked against what core writes ([architecture.md](architecture.md#the-contracts)).

## Map

Module by module: [architecture.md](architecture.md).

- `src/core/` (`@yggi/webmidi/core`, pure): messages (`surfaces.ts` a player's, `messages.ts` the wire), named controls (`named.ts`), keyboard, drum maps, ports (`port.ts`, `routing.ts`), the clock offset, bends and MPE, notes out (`out.ts`), clock out, the link (`link.ts`), the patchbay's book (`setups.ts` and neighbours), bridges, SysEx
- `src/core/panels/` (`@yggi/webmidi/panels`, pure): control panels kept, instantiated, played (`PanelRuntime`)
- `src/web/` (`@yggi/webmidi/web`): Web MIDI access, ports, a SysEx transport, the book in `localStorage`, the link probed
- `src/ui/` (`@yggi/webmidi/ui`): the patchbay's Svelte components, presentational, drawn by cell-ui's ui tokens and controls (decision 018); `src/ui/panels/` a panel to play
- `src/testing/` (tests only): the fakes; `site/`: the standalone patchbay page (`npm run site`), not in the package

## Gates

What fails silently until it fails, and the fix: `types/` stale (`npm run types`); a host global in core (move it to `web`); a Node global in web (use the browser's); a forbidden import (`tools/layering.ts`: the import goes); a `midi-rx` vector neither run nor recorded (a decision); this page with `AGENTS.md` over 16 KB (`tools/reading-list.ts`: condense, as a change of its own).

## Decisions

One line each; the record has the rationale. → [decisions/](decisions/README.md)

- 001 · A MIDI layer of its own: three layers, never importing cells · → decisions/001-a-midi-layer-of-its-own.md
- 002 · Setups: a device's profile by port name, shared by every setup; routes per setup and context; inputs as rows · → decisions/002-setups-device-profiles-and-inputs-as-rows.md
- 003 · What an input plays: `none`, `default` or a row, per setup; presets by an input's kind · → decisions/003-what-an-input-plays.md
- 004 · The built-in as an output: the device's own sound a column, no MIDI · → decisions/004-the-built-in-as-an-output.md
- 005 · Control panels: data and a virtual device, templates repeated, a total expression language; outside 1.0 · → decisions/005-control-panels.md
- 006 · A port kept is found by its name, one port to one output · → decisions/006-a-port-kept-is-its-names.md
- 007 · Panels in the patch: a row and a column each (`panel:<id>`), Plays `'none'` by default · → decisions/007-panels-in-the-patch.md
- 008 · Silencing is two things: `panic` (state, with a tail) and `sweep` (stateless) · → decisions/008-silencing-is-two-things.md
- 009 · The link measured in parts, rated in two tiers from limits labelled speculative · → decisions/009-the-link-measured-in-parts.md
- 010 · A crossing of several channels; the file is version 3 only when it holds one · → decisions/010-a-crossing-of-several-channels.md
- 011 · An absent crossing sends nothing; Cell studio's migration stays app-side · → decisions/011-an-absent-crossing-sends-nothing.md
- 012 · What 1.0 promises: core, web, the patchbay's ui, testing; not the panels; source, not compiled · → decisions/012-what-1-0-promises.md
- 013 · Bridges: offered a column, taken a row, never crossing; a bridge gone releases its notes · → decisions/013-bridges.md
- 014 · Driven controls: a frontend's source moves a panel's control, stamped, never against a hand, rate-bound · → decisions/014-driven-controls.md
- 015 · A panel drawn as its device: sizes, tints, pads' layout, tabs; nothing on the wire changes (proposed) · → decisions/015-a-panel-drawn-as-its-device.md
- 016 · Named controls: a binding's address with a name, an index, a learner, any message in words (proposed) · → decisions/016-named-controls.md
- 017 · Named controls in a setup: optional, a device's own, in its profile and a setup's file · → decisions/017-named-controls-in-a-setup.md
- 018 · The ui drawn by cell-ui: an optional peer, its knob, fader, XY pad, button and switch, its `--cell-ui-*` tokens; `--wm-*` dropped · → decisions/018-the-ui-drawn-by-cell-ui.md
