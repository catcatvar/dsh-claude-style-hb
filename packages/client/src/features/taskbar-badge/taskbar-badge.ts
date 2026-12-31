import { TASKBAR_BADGE_PATH } from '@dsh-claude-style/contracts/routes'
import { readHostJson } from '@dsh-claude-style/engine/resource'
import { readPrefs, subscribePrefs } from '../../core/prefs'
import { attentionCount } from '../../shared/attention'
import { createAttentionFeed } from '../../shared/attention-feed'
import type { AttentionReading } from '../../shared/attention'
import type { HostContext } from '@dsh-claude-style/engine/host'
import type { FeatureUi } from '../../core/feature'
import type manifest from './taskbar-badge.manifest'

/** One badge as the wire carries it: the count and the two names the host resolves (D119). */
interface BadgeRequest {
  count: number
  color: string
  size: string
}

/**
 * Post the unread badge to the host half, one request in flight at a time: the
 * status feed can publish several times while a request runs, and only the last
 * look matters, so a newer one waits for the running one instead of queueing a
 * request each (D119).
 */
function createBadgeSender() {
  /** The look the host has taken, in the form the wire uses; null until the first one lands. */
  let delivered: string | null = null
  /** The look waiting for the running request to answer. */
  let waiting: BadgeRequest | null = null
  let inFlight = false
  let warned = false

  const signature = (request: BadgeRequest) => `${request.count}|${request.color}|${request.size}`

  function flush(request: BadgeRequest) {
    inFlight = true
    waiting = null
    void readHostJson(TASKBAR_BADGE_PATH, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(request),
    }).then(() => {
      delivered = signature(request)
    }, (error: unknown) => {
      // The badge is decoration beside the marks the page draws itself: a host
      // that refuses it stops it for this generation rather than reaching the
      // status feed (D12).
      if (warned) return
      warned = true
      console.warn('taskbar-badge: the host refused the unread badge', error)
    }).finally(() => {
      inFlight = false
      const next = waiting
      if (next === null || signature(next) === delivered) return
      flush(next)
    })
  }

  return {
    post(request: BadgeRequest) {
      if (inFlight) {
        waiting = request
        return
      }
      if (signature(request) === delivered) return
      flush(request)
    },
  }
}

/**
 * The taskbar's unread badge (D119). The page owns the count — it is the side that
 * reads the host's per-session status — and the host half owns the glyph, because
 * an overlay icon is a shell surface no page can reach.
 *
 * Nothing here touches the DOM: the count follows the same status snapshots the
 * cues read, through the one feed that subscribes to them, and the colour and size
 * are preference pairs the host resolves.
 */
export function install(ctx: HostContext, ui: FeatureUi<typeof manifest>) {
  const sender = createBadgeSender()
  let disposed = false
  /** The count the status feed last reported; a new colour or size redraws it as it stands. */
  let count = 0

  function post() {
    const prefs = readPrefs()
    sender.post({ count, color: prefs.taskbarBadgeColor, size: prefs.taskbarBadgeSize })
  }

  function publish(readings: ReadonlyMap<string, AttentionReading>) {
    if (disposed) return
    count = attentionCount(readings)
    post()
  }

  // The moments are none of this feature's business; it wants the reading itself.
  const feed = createAttentionFeed(ctx, () => undefined, publish)
  // The look is a preference pair: a new colour or size redraws the badge that
  // stands, without waiting for the next status publication.
  const stopPrefs = subscribePrefs(() => {
    if (!disposed) post()
  })
  ui.taskbarBadge = {}

  return () => {
    disposed = true
    stopPrefs()
    feed.dispose()
    delete ui.taskbarBadge
    // The badge stands on the taskbar after the page stops drawing, so a feature
    // leaving hands the count back instead of leaving a stale one behind.
    const prefs = readPrefs()
    sender.post({ count: 0, color: prefs.taskbarBadgeColor, size: prefs.taskbarBadgeSize })
  }
}
