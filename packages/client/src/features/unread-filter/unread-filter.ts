import { hostSessions, hostSessionStatus, hostSnapshot, hostWorkspaces } from '@dsh-claude-style/engine/host'
import { readPrefs } from '../../core/prefs'
import { nextExpiry, nextHold, unreadLike, withinHold } from '../../shared/sidebar-hold'
import { installSidebarFilter } from '../../shared/sidebar-filter-feature'
import { keptWorkspaceGroups } from '../../shared/sidebar-filter-groups'
import { copy } from './copy'
import type { HostContext } from '@dsh-claude-style/engine/host'
import type { FeatureUi } from '../../core/feature'
import type manifest from './unread-filter.manifest'

/**
 * The unread-only filter (D124): a button in the sidebar's workspace header,
 * immediately left of the favorites-only star. While it is on, the list keeps
 * only the sessions the host marks as finished and unread (and blank sessions,
 * which the host shows as a fresh conversation) and only the workspaces that
 * hold one; everything else is hidden in place, the same way the favorites
 * filter hides its rows (shared/sidebar-row-filter.ts).
 *
 * The choice is remembered in this browser, beside the favorites filter's own.
 */

/** The favorites star's box: the unread button stands immediately left of it. */
const FAVORITES_ACTIONS_SELECTOR = '.dsh-claude-favorites-filter-actions'

/** The envelope: the same 16px grid and 1px stroke as the host's own header icons. */
const UNREAD_SVG = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="3.5" width="12" height="9" rx="1.5"/><path d="M2.5 4.5 8 8.5l5.5-4"/></svg>'

export function install(ctx: HostContext, ui: FeatureUi<typeof manifest>) {
  let disposed = false
  /**
   * The sessions that stopped being unread and the moment each did, so a row the reader
   * just opened does not vanish under the pointer (D124).
   */
  let held = new Map<string, number>()
  /** The unread set the last pass read; null before the first pass has read one. */
  let previous: Set<string> | null = null
  /** The grace the preference asks for, in milliseconds; 0 is the filter without its grace. */
  let holdMs = 0
  /** The clock this pass reads, so every row of one pass is judged at the same moment. */
  let passNow = 0
  let timer: ReturnType<typeof setTimeout> | null = null

  function schedule() {
    if (!disposed) ui.schedule?.()
  }

  /** The grace the preference names, in milliseconds; an unreadable value keeps the row at once. */
  function holdMilliseconds(): number {
    const minutes = Number.parseInt(readPrefs().unreadFilterHold, 10)
    return Number.isFinite(minutes) && minutes > 0 ? minutes * 60_000 : 0
  }

  /** Every session that reads as unread right now: finished unread, or still running. */
  function unreadNow(): Set<string> {
    const out = new Set<string>()
    const live = hostSnapshot(hostSessionStatus(ctx))
    if (live === null) return out
    for (const [id, status] of live) if (unreadLike(status)) out.add(id)
    return out
  }

  /**
   * Whether one session stays listed while the filter is on: the host marks it unread,
   * the host draws it as a blank placeholder, or it stopped being unread a moment ago
   * and the grace the preference names has not run out (D124).
   */
  function keep(id: string) {
    const live = hostSnapshot(hostSessionStatus(ctx))
    const status = live?.get(id)
    const summary = hostSnapshot(hostSessions(ctx)?.list)?.byId?.[id]
    if (unreadLike(status) || summary?.blank === true) return true
    return withinHold(held, id, passNow, holdMs)
  }

  /** Wake once for the earliest mark that runs out, so a held row leaves without another press. */
  function arm(now: number) {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
    const due = nextExpiry(held, holdMs)
    if (due === null) return
    timer = setTimeout(() => {
      timer = null
      schedule()
    }, Math.max(0, due - now) + 40)
  }

  /**
   * One pass of the whole filter: read the clock and the grace, move the marks on, then
   * let the shared filter mark the list (D124).
   */
  function sync() {
    if (disposed) return
    passNow = Date.now()
    holdMs = holdMilliseconds()
    const current = unreadNow()
    held = nextHold(previous ?? current, current, held, passNow, holdMs)
    previous = current
    filter.pass()
    arm(passNow)
  }

  const filter = installSidebarFilter({
    token: 'unread',
    storageKey: 'dsh-claude-style-hb.unreadOnly',
    boxClassName: 'dsh-claude-unread-filter-actions',
    triggerClassName: 'dsh-claude-unread-filter-trigger',
    iconClassName: 'dsh-claude-unread-filter-icon',
    svg: UNREAD_SVG,
    label: () => copy('unreadOnly'),
    leftOf: FAVORITES_ACTIONS_SELECTOR,
    keep,
    schedule,
    sources: () => [hostSessionStatus(ctx), hostSessions(ctx)?.list, hostWorkspaces(ctx)?.list],
    groups: () => keptWorkspaceGroups(ctx, keep),
  })

  ui.unreadFilter = { sync, skipOnContentOnly: true }

  return () => {
    disposed = true
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
    delete ui.unreadFilter
    filter.dispose()
  }
}
