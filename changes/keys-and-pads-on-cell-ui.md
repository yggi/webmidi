### Changed
- A panel's keyboard and pads are cell-ui's `Keys` and `Pads` (decision 018, `@yggi/cell-ui` v0.10.0, its decision 011): one surface under both, a finger each, a slide striking each key or pad it crosses, two fingers holding one until the last lifts; a keyboard keeps its panel's span, a pad strikes at 100 and shows its label, else its note. A pad's accessible name is its face, its group's name the control's label. Nothing on the wire changes. **Migration:** move the pin of `@yggi/cell-ui` beside this one to `github:yggi/cell-ui#v0.10.0` (v0.9.0's `surface.svelte.ts` broke Vite's dependency optimizer; v0.10.0's surface is plain TypeScript).

### Removed
- `Keys` from `@yggi/webmidi/ui/panels`. **Migration:** take `Keys` from `@yggi/cell-ui/widgets`: `onnote({ note, velocity, on })` in place of `onstrike` and `onunstrike`, `sounding` in place of `lit`.
