# 016 · Named controls: a control known by its name, where a binding is, and learned from what a device sends; any message told in words

**Date:** 2026-12-06 · **Status:** proposed (the owner asked on 2026-12-06 for "the webmidi issue", and to "check if you can resolve the webmidi issue right away") · Issues: [#100](https://github.com/yggi/webmidi/issues/100) · Builds on [005](005-control-panels.md)

## Context

yggi/cell-universe's MIDI log labels what it hears by name: *Macro 1 · Osc* for `CH 1 · CC 80`, the names its drivers take from a vendor's document and those a person learns, kept on the device's page (its decision 027, merged in yggi/cell-universe#19, read).
Telling a message in words, knowing a control by its name and learning one from a device are the same for Cell studio, Jambot and KO-Multitool; cell-universe wrote them pure, importing only `readChannelMessage`, so they could come here.
A panel's binding already says where a control is (`{ kind, number }` on a channel, decision 005); what was missing is a name for that place and a way to find it from a message.

## Decision

- **A named control is a binding's address with a name** (`src/core/named.ts`, `NamedControl`): a channel 1–16, a `kind` of the panels' `BindingKind`s, a number where the kind has one (0–127, or 0–16383 for an NRPN or an RPN, MSB × 128 + LSB), its name, the part of the device it belongs to, who named it (`source`, a word: `driver`, `learned`, or a frontend's own) and what its values mean.
  The channel is 1–16, as a device's manual and a binding count it, not the wire's nibble (the hub's glossary, *channel*).
- **An index labels a message** (`indexControls`, `addressOf`, `addressOfMessage`): by default a learned name wins over a driver's, whatever the order they come in; a frontend may rank its sources otherwise.
- **A learner folds what a device sends** (`Learner`): one row per port and address, with how often, the lowest, highest and last value. A knob turned is one CC with its range; an NRPN or RPN is one row, read by `ParameterReader`, its select and data entry not rows of their own; notes, program changes, the bend and pressure are rows as they come; a note-off, poly pressure, a system message and a SysEx are passed over.
- **Any message told in words** (`describeMessage`): a channel message's kind, channel, number and value; a system message by name; a SysEx by its maker for an ID in `SYSEX_MAKERS` (ten, the family's devices' makers and the universal IDs).
- Everything here reads; nothing sends, so nothing on the wire changes.

## Not decided here

- Whether a setup's `DeviceProfile` carries a device's named controls, so a route can be read and chosen by name: that changes the `.midisetup.json` file (decision 002), and waits for the owner.
- Where a recording of the wire is kept: a trace file (`midi-trace/1`) is a candidate for a hub contract, not this layer's.

## Consequences

- cell-universe can replace its own copy (`src/core/midi/describe.ts`, `controls.ts`) with this at the tag that ships it; its `controls:` on a device page keeps its own spelling (`cc: 74`, `nrpn: "msb:lsb"`), which reads into a `NamedControl` field by field.
- *Control* means two things now, a panel's knob or button (decision 005) and a named control, the place a binding speaks to; the hub's glossary says which is which.
