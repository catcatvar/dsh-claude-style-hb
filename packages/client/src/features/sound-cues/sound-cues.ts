import { SOUND_SLOT_APPROVAL, SOUND_SLOT_COMPLETION, SOUND_SLOT_QUESTION, SOUND_TRIGGER_ALWAYS, SOUND_TRIGGER_UNFOCUSED, SOUND_VOLUME_MAX, SOUND_VOLUME_MIN } from '@dsh-claude-style/contracts/sound'
import { readPrefs } from '../../core/prefs'
import { createAttentionFeed } from '../../shared/attention-feed'
import { createSoundPlayer } from './player'
import type { AttentionEvent } from '../../shared/attention'
import type { SoundChoice, SoundSlot } from '@dsh-claude-style/contracts/sound'
import type { Prefs } from '../../constants'
import type { HostContext } from '@dsh-claude-style/engine/host'
import type { FeatureUi } from '../../core/feature'
import type manifest from './sound-cues.manifest'

/** Two cues inside this window are one moment, and the reader's prompt takes it. */
const CUE_WINDOW_MS = 200

/** The slot each attention event answers (D120). */
const SLOT_OF_EVENT: Readonly<Record<AttentionEvent, SoundSlot>> = {
  permission: SOUND_SLOT_APPROVAL,
  question: SOUND_SLOT_QUESTION,
  finished: SOUND_SLOT_COMPLETION,
}

/** Which preference holds each slot's own voice. */
const PREF_OF_SLOT: Readonly<Record<SoundSlot, 'soundApproval' | 'soundQuestion' | 'soundTurnComplete'>> = {
  [SOUND_SLOT_APPROVAL]: 'soundApproval',
  [SOUND_SLOT_QUESTION]: 'soundQuestion',
  [SOUND_SLOT_COMPLETION]: 'soundTurnComplete',
}

/**
 * Whether a cue may sound now: `always`, `unfocused` only while the page is out of
 * front, and `off` never (D120). A page the reader is looking at is the page they
 * can already see, so `unfocused` is what spares them a cue about it.
 */
function maySound(prefs: Prefs): boolean {
  if (prefs.soundTrigger === SOUND_TRIGGER_ALWAYS) return true
  if (prefs.soundTrigger !== SOUND_TRIGGER_UNFOCUSED) return false
  return document.visibilityState === 'hidden' || !document.hasFocus()
}

/** The volume a cue is sent at, as the gain both the route and the synth read. */
function gainOf(prefs: Prefs): number {
  const percent = Number.parseInt(prefs.soundVolume, 10)
  if (!Number.isFinite(percent)) return 0
  const held = Math.min(SOUND_VOLUME_MAX, Math.max(SOUND_VOLUME_MIN, percent))
  return held / SOUND_VOLUME_MAX
}

/**
 * The cues the reader asked for (D120). Each moment has a slot of its own, so a
 * finished turn, an approval and a question need not sound alike; one trigger decides
 * when any of them is heard, and one volume how loud.
 *
 * Both read the host's own status, the host half plays the macOS system sounds where
 * it has the file, and the browser synthesises every voice where it does not.
 */
export function install(ctx: HostContext, ui: FeatureUi<typeof manifest>) {
  const player = createSoundPlayer()
  let disposed = false
  let timer: number | null = null
  let pending = new Set<AttentionEvent>()

  /** The reader's prompt outranks a question, and either outranks a finished run. */
  function momentOf(events: ReadonlySet<AttentionEvent>): AttentionEvent | null {
    if (events.has('permission')) return 'permission'
    if (events.has('question')) return 'question'
    if (events.has('finished')) return 'finished'
    return null
  }

  function flush() {
    timer = null
    if (disposed) return
    const events = pending
    pending = new Set()
    const moment = momentOf(events)
    if (moment === null) return
    const prefs = readPrefs()
    if (!maySound(prefs)) return
    const voice: SoundChoice = prefs[PREF_OF_SLOT[SLOT_OF_EVENT[moment]]]
    if (voice === 'none') return
    // The player reports its own downgrade to the browser voices; a cue never
    // throws into the status subscription that asked for it (D12).
    void player.play(voice, gainOf(prefs))
  }

  function queue(event: AttentionEvent) {
    if (disposed) return
    pending.add(event)
    if (timer === null) timer = window.setTimeout(flush, CUE_WINDOW_MS)
  }

  const feed = createAttentionFeed(ctx, queue)
  // No scheduler hook: the cue follows the host's snapshots, not the DOM.
  ui.soundCues = {}

  return () => {
    disposed = true
    if (timer !== null) window.clearTimeout(timer)
    timer = null
    feed.dispose()
    player.dispose()
    delete ui.soundCues
  }
}
