# 013 · Bridges: a bridge offered is a column, a bridge taken a row, kept by name; one never crosses the other, and a bridge that goes releases its notes

**Date:** 2026-12-04 · **Status:** accepted (the owner chose yggi/jambot#785's recommendations on 2026-12-04, and ruled on this record's own choices on 2026-12-05: the prefixes `bridge-out:` and `bridge-in:` and the 64-character limit accepted; the release also re-centres a bend and zeroes channel pressure where the bridge left them) · Issues: [#89](https://github.com/yggi/webmidi/issues/89), yggi/jambot#785 · Builds on [005](005-control-panels.md), [006](006-a-port-kept-is-its-names.md), [007](007-panels-in-the-patch.md), [008](008-silencing-is-two-things.md)

## Context

The owner, 2026-12-04: "midi-bridges/tunnels between clients. client A can send an improvisation from their keyboard to client B, who can route it into any output."
A bridge is a port with no device behind it, as a panel is (decisions 005 and 007): what goes in, A's session carries to B; what comes out, B's session hands in.
The session, who may offer and take a bridge, and its timing (as heard, or stamped and played after a buffer) are the frontend's (yggi/jambot#785, the session contract in yggi/music-commons).
webmidi needs no network and no session; it owns the two kinds in the patch, their keys in the book, and two rules that keep a bridge safe: no loop, and no note left held.

## Decision

- **A bridge offered is a column** of the matrix, under `bridge-out:<name>` (`bridgeOutKey`), named in the setup (`Setup.bridgesOut`, `withBridge(book, 'out', name, on)`).
  Rows cross it as they cross an output: a frontend's row, an input's, a panel's, on a channel, a set of them or as played; `forwardsOf` forwards to it under its key while the setup offers it.
  Its bytes go to a callback the frontend gives, in place of a `MIDIOutput`: `bridgePort(send)` is a `MidiPort`, so `MidiOut` and the forwards reach it as they reach a device, and it passes channel voice messages only, one at a time, with the timestamp they were given (`channelVoiceOf`).
  It is not an entry of `outputs`: no profile, no slot number, not counted by `fit`, and no clock (`withClock` refuses it; the session keeps its own time).
- **A bridge taken is a row**, under `bridge-in:<name>` (`bridgeInKey`), named in the setup (`Setup.bridgesIn`, `withBridge(book, 'in', name, on)`).
  The frontend hands its bytes to `forwardsOf(book, context, bridgeInKey(name), data)` and `panelForwardsOf`, which route them as an input's row is routed; a row the setup doesn't take sends nothing, whatever a file kept for it.
  It takes a Plays choice as an input's does (decision 003), `'none'` by default, and, like a panel's (decision 007), it never follows every input's (`ANY_INPUT`): nothing reaches a frontend's row or hardware that the person didn't route.
  The matrix offers that choice only where the frontend asks (`bridges.plays`), since Jambot's first slice has the Muse hear no bridge (yggi/jambot#785, choice 4).
- **The keys are kept by the bridge's name**, as a port is (decision 006): a setup that took "Ana's keys" finds it again when Ana offers it in the next session, and its crossings and its choice wait for it meanwhile ("not offered now" in the matrix).
  A name is trimmed and 1 to `MAX_BRIDGE_NAME` (64) characters, the bound panels' ids have; a name is the frontend's to make unique among the players (Jambot names a bridge by the player the host seated, never by what a client says of itself).
  Two prefixes, not one key for both sides as a panel has: a player may offer "Keys" and take another's "Keys", and the two are different bridges.
- **No loops: a bridge taken never crosses a bridge offered** (`loops(row, column)`), since A → B → A would feed back.
  `withCrossing` refuses it (the book as it is), `readBook` and `importSetup` drop it, and `forwardsOf` sends none even from a book made by hand.
  The row a bridge taken plays (`forwardsAsPlayed`) doesn't carry it to a bridge offered either; the matrix draws the crossing as a dash.
  A panel's column may be crossed by a bridge taken, and a panel's row may cross a bridge offered: a panel echoes nothing it is sent (decision 007), so nothing loops through it.
- **No stuck notes: a bridge that goes releases what it holds**, as decision 008's cut.
  `BridgeNotes` keeps, per bridge taken, each note-on sent (by output, channel and note) until its note-off, each sustain pedal down until it is let up, each pitch bend off centre until it is back at 8192, and each channel pressure above 0 until it is back at 0, from the forwards the frontend says it sent (`sent`).
  When the frontend says the bridge has gone (its link dropped, its sender withdrew it, this setup gave it up, a panic), `gone(name)` gives a note-off for every note still held, then a pedal up for every pedal still down, then a bend at the centre for every bend left off it, then pressure 0 for every pressure left above it, each to the output and on the channel it was sent to, whatever the book says by then.
  A bend left bent detunes the next note anyone plays on that channel, so it is reset as a note is released; only an output and channel the bridge itself bent or pressed is sent anything, so a bend another player set there is left alone.
  Releasing by what was sent, not by the book (decision 007 routes a panel's release by the book of before), holds when a crossing changed or the bridge was given up since the note began.
- **Giving a bridge up takes its routes with it**: an offer's column in every row and context, a bridge taken its row and its Plays choice; the matrix asks first when there are any, as for an output or a panel.
- **The matrix draws them where the frontend gives `bridges`** (`{ offered, plays? }`, the names other players offer now): the setup's offers as columns after the panels ("BRIDGE OUT"), its bridges taken as rows after the panels' ("BRIDGE"), a bridge offered and not taken as a chip that takes it, and "Offer an output…", a name typed, which offers one. A frontend that gives none draws none.
- **No version bump.** The book stays version 1 and a setup's file version 2: a reader from before drops `bridgesOut`, `bridgesIn` and a bridge's Plays, and keeps the routes, whose keys it cannot send anywhere (no output has them), which is decision 003's forward reading.

## Why

- A bridge is the panel's pattern with a session behind it, so it costs the book two lists and the forwarding one guard, and a frontend that has no bridges sees no change.
- A port's shape (`MidiPort`) for an offer means the frontend's notes reach a bridge exactly as they reach a device, stamped by `MidiOut`, with no second sending path.
- Refusing the loop in the book, the reader and the forwarding each means a bad crossing can't be made, can't be kept, and can't be sent.

## Consequences

- On the wire: nothing changes for a setup with no bridges; a bridge's bytes go to the frontend's callback, never to a port.
- A frontend wires three things: the offers to its session (`bridgePort` under each `bridgeOutKey`, which it looks up by a forward's `output` as it looks up a device by its key), the bytes it receives to `forwardsOf` on the bridge's row (noting them with `BridgeNotes.sent`), and `BridgeNotes.gone` whenever a bridge goes.
- The standalone page (`site/`) has no session and offers no bridges.
- Open: whether the matrix should say which player offers a bridge (the name carries it in Jambot).
