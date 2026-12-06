# 017 · Named controls in a setup: optional, a device's own, kept with its profile and carried by a setup's file

**Date:** 2026-12-06 · **Status:** accepted (the owner ruled on 2026-12-06: "webmidi should optionally keep the named controls in its setup files") · Builds on [002](002-setups-device-profiles-and-inputs-as-rows.md), [016](016-named-controls.md)

## Context

Decision 016 named controls and left open where they are kept: a frontend kept its own (cell-universe on its device pages, its decision 027), and a setup could not read a route by name.
What is true of a device is kept in its profile, by its port's name, shared by every setup (decision 002); a device's names are such a fact.

## Decision

- **A device's profile may hold its named controls**: `DeviceProfile.controls`, optional, a list of `NamedControl` (decision 016), absent when it has none, so a book or a file with no names is written as it was.
- **They are a device's own, never the defaults'**: a device with no profile of its own has none, and a profile made from the defaults takes none of theirs.
- **Read field by field** (`readNamedControls`): a name (1–64 characters), a channel 1–16, a `BindingKind` and the number it carries (0–127; 0–31 for `cc14`; 0–16383 for an NRPN or an RPN; none for a program change, the bend or pressure) are needed; a part (64), a source (a word of 32, `learned` when absent) and what the values mean (128 of 64) are kept where they read. One per address and source, the first; 1,024 a device at most; the rest dropped.
- **Named, renamed and let go** (`withControl`, `withoutControl`), read (`controlsOf`) and indexed to label what a route carries (`controlIndexOf`, a learned name over a driver's).
- **A setup's file carries them** as it carries its devices' profiles (`exportSetup`), and an import takes them where the book has no profile of that device (decision 002). The file's version stays 2 (3 with a set crossing): a reader from before drops the field, as it drops any it doesn't know, and keeps the rest of the profile.

## Consequences

- The patchbay shows them: the inspector lists a device's named controls by part, each let go there (a name is given by a frontend, or learned, not typed in the patchbay); a crossing's words say the part a channel is on its device (`channel 1, Synth 1`), from `partsByChannel`, a learned part before a driver's.
- A frontend that keeps names of its own (cell-universe's device pages) may write them into the book, or keep its own and read both.
- Nothing on the wire changes.
