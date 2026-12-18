# 018 · The ui drawn by cell-ui: an optional peer, its controls and its tokens, `--wm-*` dropped

**Date:** 2026-12-18 · **Status:** accepted (the owner, 2026-12-18: "peer dependency, drop it, controls in ui", on the plan to lift webmidi's UI into cell-ui and have webmidi import it) · Amends [005](005-control-panels.md), [012](012-what-1-0-promises.md), [015](015-a-panel-drawn-as-its-device.md)

## Context

webmidi's `ui` drew its own knob, fader, XY pad, button and switch, and coloured every component by a palette of `--wm-*` properties, repeated in full in each of ten components, light first with a dark one by the system's scheme.
cell-ui, the family's shared views and components, grew a ui layer (its decision 009) with a look of `--cell-ui-*` tokens, and took those five controls as its own (its decision 010, v0.8.0, lifted from here @ a5fb8d5).
A frontend such as cell-universe mapped the same colours twice, once to `--wm-*` and once to `--cell-ui-*`, and its `--wm-radius` was a length where webmidi read a scale.

## Decision

- **`@yggi/cell-ui` is an optional peer dependency** (`github:yggi/cell-ui#v0.10.0` now), as Svelte is: only `ui` and `ui/panels` import it, so a frontend that pins both gets one copy; `core`, `web` and `testing` import no package, as before (`tools/layering.ts`).
- **The panel view's knob, fader, XY pad, button and switch are cell-ui's** (`@yggi/cell-ui/ui`), with the props they had; webmidi's copies and `drag.ts` are gone, its pads following a pointer by cell-ui's `follow`. A control's tint is its `tint` prop; its size is cell-ui's `--cell-ui-unit`, which the view sets from its unit and a control's `size`.
- **Every component reads cell-ui's ui tokens**: the palette is the same ten names, each a `--cell-ui-*` token (text, soft, faint, line-strong, line, panel, raise, accent, ok, look); the fonts are `--cell-ui-sans` and `--cell-ui-mono`; the corners are `--cell-ui-radius`, a length, scaled per shape.
- **`--wm-*` is dropped outright, no aliases**: a frontend maps cell-ui's tokens, or imports `@yggi/cell-ui/ui/controls.css` once for their defaults (dark, light under `.cell-ui-light`); the panel's unit is `--cell-ui-unit`; a keyboard's white key is half a unit, and at least 44 px on a touch screen, in place of `--wm-key-width`.
- **The keys and the pads are cell-ui's too** (v0.9.0, its decision 011): one surface under both, a finger each, a slide striking each key or pad it crosses; a panel's keyboard is a fixed span (`fit` off) named by core's `keyName`, its pads struck at 100, each lit in its tint or, for a key, in the hub's pitch colour. `@yggi/webmidi/ui/panels` no longer exports `Keys`: a frontend takes cell-ui's.

## Why not the others

- A plain dependency on a cell-ui tag: a frontend pinning another tag of cell-ui would carry two copies, two sets of tokens and two frame loops.
- `--wm-*` kept as aliases for a release: every frontend maps both meanwhile, and the scale that `--wm-radius` was in one place and a length in another stays ambiguous.
- Defaults repeated in each component as fallbacks: the palette drifts from cell-ui's, which is what this ends.

## Consequences

- A frontend's patchbay and panels look as its cell-ui tokens say; one that maps neither and imports no `controls.css` draws them unstyled, so the migration names the import.
- What decision 012 promised of `--wm-*` is now `--cell-ui-*`'s, at cell-ui's tag; a change to a token's name there is a change here.
- The site maps the tokens to the palette it had, light and dark by the system's scheme, and imports `controls.css`.
