# 014 · Driven controls: a panel's control moved by a source the frontend names, stamped, never against a hand, at most once per binding per interval

**Date:** 2026-12-04 · **Status:** proposed (the owner agreed to the split on yggi/jambot#784, 2026-12-04: guides that are notes are cells lines, guides that are controls are panels driven by the frontend; this record waits for the owner's word on its own choices: the field, the rate bound and its default, the two examples' numbers) · Issues: [#90](https://github.com/yggi/webmidi/issues/90), yggi/jambot#784 · Builds on [005](005-control-panels.md), [007](007-panels-in-the-patch.md)

## Context

Jambot's guides are silent helpers that state what the band knows so hardware follows it (yggi/jambot#784).
Those that are controls (the band's energy as a controller, the next section as a program change) are a panel's control moved by a value the frontend gives, in place of a hand, and configured per client as panels are.
Decision 005 named this tier ("rules and variables, when a signal, do an action, are the next tier, still data") and deferred a rate bound to it; this is its smallest form.

## Decision

- **A source is the frontend's, by name.** A frontend gives a runtime the values it can drive, each a name and a range (`DriveSource`: `{ name, range: [lo, hi] }`, the value at a control's 0 and its 1, either way round).
  The names are not webmidi's vocabulary; Jambot's are `energy` (0 … 1, the bar's energy glided across it), `section` (the next section's kind by index, 0 … 11), and `bar` and `phrase` (positions) when a guide needs them.
  A range that isn't two different finite numbers is no source, and a name given twice keeps its first.
- **A control may be driven by a source**: `drive`, a field on the control, the source's name as text (a name as a parameter's is spelled, 1 to 32 characters), read by `readPanel` field by field.
  A `button`, a `switch`, a `knob` and a `fader` can be driven (`DRIVABLE`: one value, which their bindings carry); a control of another type that names a source is said and left still.
  A source the frontend doesn't offer leaves its control still and is said in words in the panel's errors, as an unresolved binding is (`nothing here drives “tempo”; it stays where it is.`); an editor, which drives nothing, keeps the field as written.
  The panel file stays `webmidi-panel` version 1: a reader from before drops the field, and the control is one a hand moves.
- **`drive(source, value, time)` moves every control the source drives**, through its bindings, as a touch moves it (`PanelRuntime.drive`; `PanelRack.drive` for every panel active, by panel id): the value is mapped onto the control's 0 … 1 by the source's range, held to it, and each binding sends only when its number on the wire changes.
- **Driven messages carry the time given.** A touch is sent at once; a drive is scheduled ahead by the frontend, as its band's notes are, so each message a drive gives comes with that time (`TimedMessage`), in the units the frontend gave it (seconds, as `OutNote.time`), and the frontend sends it stamped, less the device's latency, as `MidiOut` does.
- **A held hand wins.** While a finger holds a driven control (`press` … `lift`), drives move nothing and send nothing; once it lets go, the control takes the next drive. Nothing jumps far: the frontend glides its values, so the next is near.
- **The rate bound: at most one message per binding per interval** (`DriveOptions.interval`, the frontend's, Jambot's step). A drive sooner than the interval after a binding's last driven message moves the control and sends nothing for that binding; the next drive past it sends where the control is by then. So the last value is never lost while the frontend keeps driving, and nothing needs a timer in core.
  A drive that changes nothing on the wire doesn't start the interval; a time earlier than the last (the transport started again) is not waited on; a time up to a microsecond short of the interval counts as the interval (a step's time summed in floating point).
  The default, when a frontend gives none, is `DRIVE_INTERVAL`, 0.125 s, a sixteenth at 120 bpm; 0 bounds nothing. Touches are not bounded: a finger is its own rate.
- **Two guides ship as examples** (`examples.ts`):
  - `EXAMPLE_ENERGY`, *Energy guide*: a fader driven by `energy`, bound to **CC 14**, a controller the MIDI specification leaves undefined, so it changes nothing on a device until a person maps it there (a filter, a send, a light).
  - `EXAMPLE_SECTION`, *Section cue*: a knob driven by `section`, bound to `program` over 0 … 11, so kind n sends program n; the frontend drives it one bar before each section starts, since a groovebox queues a pattern change to the end of the pattern playing.

## Rejected

- **A timer that sends the held-back value at the interval's end**: core has no timers, and a frontend that drives each step sends it at the next step anyway.
- **A source's value as an expression in the binding** (decision 005 rejected free value expressions in a binding): the binding stays linear and two-way; a mapping that isn't linear is a rule, the next tier.
- **A program per section kind by a repeated group's override**, as #90 sketched: an override carries a label only, and a selector control type doesn't exist yet. The section cue is linear over the kinds; an offset is the binding's range. A table from kind to program waits for the owner's word (a selector type, or an override that carries a number).

## Consequences

- On the wire: nothing changes for a panel with no driven control. A driven one sends what a touch would send, with a time.
- `PanelRuntime` and `PanelRack` take an optional second argument, `DriveOptions`; a frontend that drives nothing passes none and sees no change.
- Not yet: a field for `drive` in `PanelEditor` (a panel file or the examples carry it until then), a driven control marked as such in `PanelView`, and rules beyond this one form.
