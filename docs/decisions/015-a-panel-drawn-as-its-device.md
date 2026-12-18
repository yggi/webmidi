# 015 · A panel drawn as its device: a control's size and tint, pads' rows and labels, a group's tabs and face, the corners a token

**Date:** 2026-12-05 · **Status:** proposed (the owner asked on 2026-12-05 to "improve the webmidi layout capabilities, so we can show an accurate representation of the device") · Issues: [#95](https://github.com/yggi/webmidi/issues/95) · Builds on [005](005-control-panels.md) · Amended by [018](018-the-ui-drawn-by-cell-ui.md): `--wm-*` is cell-ui's `--cell-ui-*`

## Context

cell-universe draws its devices' remote controls with these panels (its decision 020, yggi/cell-universe#12, at v0.13.0).
A panel couldn't say how a device looks: the EP-133's twelve pads stand three to a row, printed `7 8 9 / 4 5 6 / 1 2 3 / . 0 ENTER`, and it plays one group of them at a time (A–D); the Circuit Tracks plays one track at a time under one row of macros.
And a frontend couldn't fit a panel to its own look and to a touch screen: the corners were fixed, and one unit sized every control, so keys big enough for a finger made every knob as big.

## Decision

- **What a panel looks like is data, beside what it sends**, every field optional, read by `readPanel` field by field as the rest; a panel without them draws as before, and the panel file stays `webmidi-panel` version 1 (a reader from before drops them, and draws the default).
- **A control's `size`**, 0.5–4, multiplies its unit (`--_unit`, from the panel's `--wm-panel-unit`); a keyboard's white key is half its unit.
- **A control's `tint`**, `#rgb` or `#rrggbb`: its colour where the widget has one (a knob's arc, a fader's fill, a switch's light, a pad at rest and struck). Only hex is kept, so nothing but a colour reaches a style.
- **A `pads`' `columns`** (1–16, four by default) and **`labels`**, the text on each pad in its notes' order (at most one for each note, 64 characters each; a pad without one shows its note number, as before). A label is plain text, not an expression.
- **A group's `tabs`**: its children one at a time, a tab for each (its label, else its name), the first until another is chosen.
  It is how the panel looks, never what it holds: every child is instantiated and in the runtime, receives and moves, and a hidden one stays in the page, so a note held when its tab is left releases on the lift as any, and leaving the panel silences it as ever (decision 008).
  The tab chosen is the view's, not the panel's: it is not kept.
  `tabs: 'left'` stands the tabs in a column beside what they show, each an equal share of its height, as the EP-133's group buttons A–D stand beside its pads (added 2026-12-05, yggi/cell-universe's remote controls).
  A row of tabs wraps within the width its group has, and a tabbed group fills the row it stands in, never narrower than the tab it shows: thirty tabs no longer widen it past its page (added 2026-12-05).
  A tab whose group has a tint is underlined in it and filled with it when chosen, as a device's track buttons (added 2026-12-05).
- **A group's `tint`**: its face, mixed into the panel's colour (28 %) so its text still reads in a light or a dark theme.
- **Two tokens for the frontend**: `--wm-radius`, a scale of every widget's corners (0 square, 1 as before; a knob stays round), and `--wm-key-width`, a white key's width, which wins over the unit, so a touch screen's keys can be 44 px with the knobs as they are.
- **A control with nothing to send is idle**: a button, switch, knob, fader or pad with no binding, no note and nothing driving it is drawn at half strength and inert (it takes no press or key), so a device's controls that MIDI doesn't reach stand where they stand, seen not played; an editor draws and chooses it as any (added 2026-12-05).
- **A control's legend** is small print at the top of its widget, taking no room of its own, text only, as a device prints a control's second function over its name (the Circuit Tracks' `Tap` over Tempo); the editor doesn't edit it yet (added 2026-12-05).
- Nothing on the wire changes: what a control sends is its bindings' and notes', as before.

## Consequences

- A driver can draw its device as it stands: the EP-133 as one grid of twelve pads three to a row under tabs A–D, labelled as printed; the Circuit Tracks as tracks under tabs.
- `PanelEditor` keeps the fields (an edit spreads the node it changes) but has no field for them yet; that is a follow-up.
- A colour beyond hex (a token's name) is not offered: a frontend sets the palette with `--wm-*`, and a panel's tint is its device's.
