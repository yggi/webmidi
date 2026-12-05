import type { Forward } from './forward';
import type { MidiPort } from './port';
/**
 * The channel voice messages in `data` (status 0x80–0xEF, each whole), in order; everything else dropped: a system
 * message (SysEx, the clock, Start and Stop: a bridge carries none, decision 013), a data byte with no status before
 * it (no running status: Web MIDI delivers whole messages), a message cut short. One array may hold several messages.
 */
export declare function channelVoiceOf(data: ArrayLike<number>): number[][];
/** What a bridge offered hands its messages to: the frontend's session, each channel voice message on its own, with the time it was given. */
export type BridgeSend = (data: number[], timestamp?: number) => void;
/**
 * A bridge offered as a port (decision 013): what is sent to it goes to `send`, the frontend's, in place of a
 * `MIDIOutput`, so `MidiOut` and the forwards of `forwardsOf` reach it as they reach a device. Only channel voice
 * messages pass, one at a time (`channelVoiceOf`); the timestamp is passed on as it came, on the page's clock.
 */
export declare function bridgePort(send: BridgeSend): MidiPort;
/**
 * The notes held through each bridge taken, by where they were sent, so none is left sounding when a bridge goes
 * (decision 013, as decision 008's cut): the frontend notes each message it sent from a bridge's row (`sent`, the
 * forwards of `forwardsOf` as they were sent; a panel's as `{ output: panelKey(id), data }`), and when the frontend
 * says the bridge has gone (its link dropped, its sender withdrew it, this setup gave it up, a panic), `gone` gives a
 * note-off for each note still held, a sustain release for each pedal still down, the bend re-centred where it was
 * left off centre and the channel pressure zeroed where it was left above 0 (a bend left bent detunes the next note
 * anyone plays there), to the output and on the channel each was sent to, whatever the book says by then. Only what
 * the bridge itself left is reset: an output and channel it never bent or pressed is sent nothing.
 */
export declare class BridgeNotes {
    #private;
    /**
     * Messages sent from a bridge's row, noted: a note-on held until its note-off on the same output and channel, a
     * sustain pedal down until it is let up, a bend until it is back at the centre, channel pressure until it is back at 0.
     */
    sent(bridge: string, forwards: readonly Forward[]): void;
    /** How many notes, pedals, bends and pressures are held through a bridge. */
    held(bridge: string): number;
    /**
     * The bridge gone: a reset for everything held through it (each note's off, then each pedal's up, then each bend
     * re-centred, then each pressure zeroed), and the bridge forgotten.
     */
    gone(bridge: string): Forward[];
}
