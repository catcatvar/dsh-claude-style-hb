/**
 * Shared sound cue contract (D120). The host plays operating-system files; the
 * package ships no audio.
 *
 * D120 extends the two fixed cues into a small manager: each moment picks a
 * voice of its own, a trigger decides whether a page in front of the reader is
 * silenced, and a volume replaces the old gain ladder.
 */

/** The system sound a session waiting on the reader plays. */
export const SOUND_POP = 'pop'
/** The system sound a finished task plays. */
export const SOUND_TINK = 'tink'
/** The synth-only voices, named so settings and the browser half agree (D120). */
export const SOUND_CHIME = 'chime'
export const SOUND_DING_DONG = 'ding-dong'
export const SOUND_DROPLET = 'droplet'
export const SOUND_MARIMBA = 'marimba'
export const SOUND_ALERT = 'alert'
export const SOUND_BELL = 'bell'

/** The cue names, as the settings and the private route carry them. */
export const SOUND_NAMES = [SOUND_POP, SOUND_TINK] as const
export type SoundName = typeof SOUND_NAMES[number]

/** Every voice a slot may pick; `none` silences that slot alone. */
export const SOUND_CHOICES = ['none', SOUND_POP, SOUND_TINK, SOUND_CHIME, SOUND_DING_DONG, SOUND_DROPLET, SOUND_MARIMBA, SOUND_ALERT, SOUND_BELL] as const
export type SoundChoice = typeof SOUND_CHOICES[number]

/** The setting's three levels: `off` silences both cues, and the two audible ones set the gain. */
export const SOUND_LEVEL_OFF = 'off'
export const SOUND_LEVEL_SOFT = 'soft'
export const SOUND_LEVEL_CLEAR = 'clear'
export const SOUND_LEVELS = [SOUND_LEVEL_OFF, SOUND_LEVEL_SOFT, SOUND_LEVEL_CLEAR] as const
export type SoundLevel = typeof SOUND_LEVELS[number]

/** The gain each level sends; `afplay`'s `-v` and the browser fallback both read it. */
export const SOUND_GAIN: Readonly<Record<SoundLevel, number>> = {
  [SOUND_LEVEL_OFF]: 0,
  [SOUND_LEVEL_SOFT]: 0.2,
  [SOUND_LEVEL_CLEAR]: 0.55,
}

/** When a cue sounds: never, only while the page is out of front, or every time. */
export const SOUND_TRIGGER_OFF = 'off'
export const SOUND_TRIGGER_UNFOCUSED = 'unfocused'
export const SOUND_TRIGGER_ALWAYS = 'always'
export const SOUND_TRIGGERS = [SOUND_TRIGGER_OFF, SOUND_TRIGGER_UNFOCUSED, SOUND_TRIGGER_ALWAYS] as const
export type SoundTrigger = typeof SOUND_TRIGGERS[number]

/** The volume a cue is sent at, as a percentage of full scale. */
export const SOUND_VOLUME_DEFAULT = '55'
export const SOUND_VOLUME_MIN = 0
export const SOUND_VOLUME_MAX = 100

/** Which cue each moment plays by default; a slot may pick another voice (D120). */
export const SOUND_CUE_PERMISSION: SoundName = SOUND_POP
export const SOUND_CUE_COMPLETION: SoundName = SOUND_TINK
/** The three moments a slot answers; the question slot has no system file, so it starts silent. */
export const SOUND_SLOT_COMPLETION = 'turnComplete'
export const SOUND_SLOT_APPROVAL = 'approval'
export const SOUND_SLOT_QUESTION = 'question'
export const SOUND_SLOTS = [SOUND_SLOT_COMPLETION, SOUND_SLOT_APPROVAL, SOUND_SLOT_QUESTION] as const
export type SoundSlot = typeof SOUND_SLOTS[number]

/** `browser` tells the page to synthesize cues when system playback is unavailable. */
export interface HostSoundCapability {
  ok: true
  playback: 'system' | 'browser'
  sounds: SoundName[]
}
