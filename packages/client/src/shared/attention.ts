import type { HostSessionListSnapshot, HostSessionStatusSnapshot } from '@dsh-claude-style/contracts/services'

/** The two readings a session's state has for the cues. */
export interface AttentionReading {
  /** The session waits on the reader right now. */
  pending: boolean
  /**
   * What it waits on: a tool approval, or a question the model asked (D120).
   * Anything else the host reports as pending reads as an approval, which is what
   * every pending interaction meant before the two were told apart.
   */
  pendingKind: 'approval' | 'question' | null
  /** The session runs, as the live status or the list's summary says. */
  running: boolean
  /** The session is a top-level conversation, not a subagent. */
  topLevel: boolean
  /** The host marks the session as finished and not yet read by the reader. */
  unread: boolean
}

/** What a reading changed: a prompt the reader has not answered, or a finished run (D120). */
export type AttentionEvent = 'permission' | 'question' | 'finished'

/**
 * What one pending interaction asks for. The host names the kind it carries; a
 * question is one whose kind says so, and every other pending interaction is an
 * approval, which is how the cues read them before the kinds were told apart.
 */
export function pendingKindOf(interaction: unknown): 'approval' | 'question' | null {
  if (interaction === undefined || interaction === null) return null
  const kind = typeof interaction === 'object' ? String((interaction as { kind?: unknown }).kind ?? '').toLowerCase() : ''
  return kind.includes('question') ? 'question' : 'approval'
}

/** One session's change, shared by the sound and system-notification readers. */
export interface AttentionChange {
  event: AttentionEvent
  sessionId: string
}

/**
 * One reading of every session the cues watch: the list's top-level rows first,
 * with the live status laid over them, then any session the status carries that
 * the list has not reached (a subagent, or a list still loading). A session the
 * list does not prove top-level counts as a child, so only its prompt can cue.
 */
export function attentionReading(status: HostSessionStatusSnapshot | null, list: HostSessionListSnapshot | null): Map<string, AttentionReading> {
  const readings = new Map<string, AttentionReading>()
  if (list !== null) {
    for (let i = 0; i < list.ids.length; i++) {
      const id = list.ids[i]
      const row = list.byId[id]
      const live = status?.get(id)
      readings.set(id, {
        pending: live?.pendingInteraction !== undefined,
        pendingKind: pendingKindOf(live?.pendingInteraction),
        running: live?.running ?? row?.running === true,
        topLevel: row?.origin !== 'subagent',
        unread: live?.completionUnread === true,
      })
    }
  }
  if (status !== null) {
    for (const [id, live] of status) {
      if (readings.has(id)) continue
      readings.set(id, {
        pending: live.pendingInteraction !== undefined,
        pendingKind: pendingKindOf(live.pendingInteraction),
        running: live.running === true,
        topLevel: false,
        unread: live.completionUnread === true,
      })
    }
  }
  return readings
}

/**
 * The cues two consecutive readings ask for. A session's first reading is its
 * baseline: a prompt already pending or a run already going makes no sound
 * until it changes. A session that stops running while a new prompt waits
 * answers both events here, and the caller's window keeps the permission cue.
 */
export function attentionChanges(previous: ReadonlyMap<string, AttentionReading>, next: ReadonlyMap<string, AttentionReading>): AttentionChange[] {
  const changes: AttentionChange[] = []
  for (const [id, now] of next) {
    const before = previous.get(id)
    if (before === undefined) continue
    if (now.pending && !before.pending) changes.push({ event: now.pendingKind === 'question' ? 'question' : 'permission', sessionId: id })
    if (now.topLevel && before.running && !now.running) changes.push({ event: 'finished', sessionId: id })
  }
  return changes
}

/** The sound-only projection; notification readers keep the session id. */
export function attentionEvents(previous: ReadonlyMap<string, AttentionReading>, next: ReadonlyMap<string, AttentionReading>): AttentionEvent[] {
  return attentionChanges(previous, next).map(change => change.event)
}

/**
 * How many sessions wait on the reader: each one the host reports unread, and
 * each holding a prompt the reader has not answered. A session that both finished
 * unread and waits on an approval counts once (D119).
 */
export function attentionCount(readings: ReadonlyMap<string, AttentionReading>): number {
  let count = 0
  for (const reading of readings.values()) {
    if (reading.unread || reading.pending) count += 1
  }
  return count
}
