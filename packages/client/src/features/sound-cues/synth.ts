import { SOUND_ALERT, SOUND_BELL, SOUND_CHIME, SOUND_DING_DONG, SOUND_DROPLET, SOUND_MARIMBA, SOUND_POP } from '@dsh-claude-style/contracts/sound'
import type { SoundChoice } from '@dsh-claude-style/contracts/sound'

/** The synth's gain under the setting's: the two system files peak near a third of full scale. */
const HEADROOM = 0.55

/** One decaying sine, from `start` down to `end`; the envelope cannot ramp to zero. */
function voice(context: AudioContext, destination: AudioNode, at: number, start: number, end: number, attack: number, decay: number, peak: number) {
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.type = 'sine'
  oscillator.frequency.setValueAtTime(start, at)
  oscillator.frequency.exponentialRampToValueAtTime(end, at + attack + decay)
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), at + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay)
  oscillator.connect(gain).connect(destination)
  oscillator.start(at)
  oscillator.stop(at + attack + decay + 0.02)
}

/** One note of a voice: `[offset, start, decay, peak]`, all in seconds and gain. */
function playNotes(context: AudioContext, destination: AudioNode, at: number, notes: readonly (readonly [number, number, number, number])[]) {
  for (let i = 0; i < notes.length; i++) {
    const [offset, start, decay, peak] = notes[i]!
    voice(context, destination, at + offset, start, start * 0.55, 0.004, decay, peak)
  }
}

/**
 * The voices the two fixed cues keep, and the four the manager adds (D120). Pop
 * and Tink follow the system files' own pitch families so the browser fallback
 * sounds like the Mac does; the rest are named after what they sound like.
 */
const NOTES: Readonly<Record<string, readonly (readonly [number, number, number, number])[]>> = {
  [SOUND_POP]: [[0, 560, 0.09, 0.45], [0.07, 500, 0.09, 0.28], [0.145, 470, 0.09, 0.15]],
  [SOUND_CHIME]: [[0, 1046.5, 0.22, 0.36], [0.09, 1318.5, 0.32, 0.32]],
  [SOUND_DING_DONG]: [[0, 784, 0.24, 0.36], [0.14, 1046.5, 0.34, 0.34]],
  [SOUND_DROPLET]: [[0, 520, 0.14, 0.36]],
  [SOUND_MARIMBA]: [[0, 659.25, 0.14, 0.31], [0.08, 784, 0.14, 0.32], [0.16, 987.77, 0.24, 0.36]],
  [SOUND_ALERT]: [[0, 880, 0.11, 0.36], [0.13, 1174.66, 0.18, 0.34]],
  [SOUND_BELL]: [[0, 1174.66, 0.55, 0.32], [0, 2349.32, 0.35, 0.09]],
}

/**
 * The browser's voices for every cue, for a machine whose host cannot play a
 * system sound and for the voices the host has no file for (D120).
 */
export function createSynth() {
  let context: AudioContext | null = null
  let release: (() => void) | null = null

  function open() {
    if (context === null) context = new AudioContext()
    if (context.state === 'suspended') void context.resume()
    return context
  }

  // A browser holds audio until the reader has acted; the first press or key
  // opens it, so the next cue is not left suspended.
  if (typeof document !== 'undefined') {
    const unlock = () => {
      open()
      cleanup()
    }
    const cleanup = () => {
      document.removeEventListener('pointerdown', unlock, true)
      document.removeEventListener('keydown', unlock, true)
      release = null
    }
    document.addEventListener('pointerdown', unlock, true)
    document.addEventListener('keydown', unlock, true)
    release = cleanup
  }

  function play(choice: SoundChoice, gain: number) {
    if (choice === 'none') return
    const audio = open()
    const at = audio.currentTime + 0.01
    const out = audio.createGain()
    out.gain.value = gain * HEADROOM
    out.connect(audio.destination)
    const notes = NOTES[choice]
    if (notes !== undefined) {
      playNotes(audio, out, at, notes)
      return
    }
    // Tink keeps its own shape: a short bright strike with one quiet octave over it.
    voice(audio, out, at, 760, 690, 0.002, 0.055, 0.72)
    voice(audio, out, at, 1520, 1520, 0.002, 0.035, 0.16)
  }

  function dispose() {
    release?.()
    if (context !== null) {
      void context.close()
      context = null
    }
  }

  return { play, dispose }
}
