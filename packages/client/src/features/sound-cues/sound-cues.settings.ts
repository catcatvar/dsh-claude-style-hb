import * as React from 'react'
import { SOUND_CHOICES, SOUND_VOLUME_MAX } from '@dsh-claude-style/contracts/sound'
import { createSoundPlayer } from './player'
import { copy } from './copy'
import type { SoundChoice } from '@dsh-claude-style/contracts/sound'
import type { Prefs } from '../../constants'
import type { SettingsControlsOf, SettingsRowView } from '../../core/feature'
import type manifest from './sound-cues.manifest'
import type { CopyKey } from './copy'

/** The line that names each voice. */
const VOICE_LABELS: Readonly<Record<SoundChoice, CopyKey>> = {
  none: 'soundVoiceNone',
  pop: 'soundVoicePop',
  tink: 'soundVoiceTink',
  chime: 'soundVoiceChime',
  'ding-dong': 'soundVoiceDingDong',
  droplet: 'soundVoiceDroplet',
  marimba: 'soundVoiceMarimba',
  alert: 'soundVoiceAlert',
  bell: 'soundVoiceBell',
}

/** The gain a preview sounds at: the row's own volume, held to the route's range. */
function previewGain(prefs: Prefs) {
  const percent = Number.parseInt(prefs.soundVolume, 10)
  if (!Number.isFinite(percent)) return 0
  return Math.min(SOUND_VOLUME_MAX, Math.max(0, percent)) / SOUND_VOLUME_MAX
}

/**
 * One moment's voice: a pick of every voice and a button that sounds the one chosen
 * (D120).
 *
 * The player is the browser half's own (features/sound-cues/player.ts), built on the
 * first press and closed with the row: the feature is not installed while the trigger
 * is off, and the pick that leaves `off` is the one that most needs a sound, so the row
 * cannot borrow the installed feature's player. A press of the voice already in force
 * still sounds: the reader pressing it again is asking to hear it again.
 */
function createVoiceControl(pref: 'soundTurnComplete' | 'soundApproval' | 'soundQuestion', labelKey: CopyKey) {
  return function VoiceControl({ prefs, write, disabled }: SettingsRowView) {
    const player = React.useRef<ReturnType<typeof createSoundPlayer> | null>(null)

    React.useEffect(() => () => {
      player.current?.dispose()
      player.current = null
    }, [])

    function preview(voice: SoundChoice) {
      if (voice === 'none') return
      if (player.current === null) player.current = createSoundPlayer()
      void player.current.play(voice, previewGain(prefs))
    }

    function pick(voice: SoundChoice) {
      write({ [pref]: voice } as Partial<Prefs>)
      preview(voice)
    }

    return React.createElement(
      'div',
      { className: 'dsh-claude-settings-inline-control dsh-claude-sound-voice' },
      React.createElement(
        'select',
        {
          className: 'dsh-claude-settings-input dsh-claude-sound-voice-pick',
          value: prefs[pref],
          disabled: disabled === true,
          'aria-label': copy(labelKey),
          onChange: (event: React.ChangeEvent<HTMLSelectElement>) => { pick(event.target.value as SoundChoice) },
        },
        SOUND_CHOICES.map(voice => React.createElement('option', { key: voice, value: voice }, copy(VOICE_LABELS[voice]))),
      ),
      React.createElement(
        'button',
        {
          type: 'button',
          className: 'dsh-claude-settings-button',
          disabled: disabled === true || prefs[pref] === 'none',
          onClick: () => { preview(prefs[pref]) },
        },
        copy('soundPreview'),
      ),
    )
  }
}

/**
 * The volume row: a percentage field and a seekbar over the range the contract
 * declares. A write happens on release or on Enter, because every write is a host
 * settings save and a page-wide preference pass.
 */
function SoundVolume({ prefs, write, disabled }: SettingsRowView) {
  const [text, setText] = React.useState(prefs.soundVolume)
  React.useEffect(() => { setText(prefs.soundVolume) }, [prefs.soundVolume])

  function commit(percent: number) {
    const held = Math.min(SOUND_VOLUME_MAX, Math.max(0, percent))
    setText(String(held))
    if (String(held) !== prefs.soundVolume) write({ soundVolume: String(held) })
  }

  /** The slider's filled share of the track, from the value the field shows now. */
  const parsed = Number.parseInt(text, 10)
  const stored = Number.parseInt(prefs.soundVolume, 10)
  let percent = Number.isFinite(parsed) ? parsed : stored
  if (!Number.isFinite(percent)) percent = 0
  const shown = Math.min(SOUND_VOLUME_MAX, Math.max(0, percent))
  const share = Math.round((shown / SOUND_VOLUME_MAX) * 100)

  return React.createElement(
    'div',
    { className: 'dsh-claude-settings-inline-control dsh-claude-sound-volume' },
    React.createElement('input', {
      className: 'dsh-claude-settings-zoom-input',
      type: 'text',
      inputMode: 'numeric',
      maxLength: 3,
      disabled: disabled === true,
      value: text,
      'aria-label': copy('soundVolumeTitle'),
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => { setText(event.target.value) },
      onBlur: () => {
        const parsed = Number.parseInt(text, 10)
        commit(Number.isFinite(parsed) ? parsed : Number.parseInt(prefs.soundVolume, 10) || 0)
      },
      onKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key !== 'Enter') return
        event.preventDefault()
        event.currentTarget.blur()
      },
    }),
    React.createElement('span', { className: 'dsh-claude-settings-zoom-unit' }, '%'),
    React.createElement('input', {
      className: 'dsh-claude-settings-zoom-range',
      type: 'range',
      min: 0,
      max: SOUND_VOLUME_MAX,
      step: 1,
      disabled: disabled === true,
      value: shown,
      'aria-label': copy('soundVolumeTrack'),
      style: { '--dsh-claude-zoom-share': `${share}%` } as React.CSSProperties,
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => { commit(Number.parseInt(event.target.value, 10)) },
    }),
  )
}

export const controls: SettingsControlsOf<typeof manifest> = {
  'sound-voice-turn-complete': createVoiceControl('soundTurnComplete', 'soundTurnCompleteTitle'),
  'sound-voice-approval': createVoiceControl('soundApproval', 'soundApprovalTitle'),
  'sound-voice-question': createVoiceControl('soundQuestion', 'soundQuestionTitle'),
  'sound-volume': SoundVolume,
}
