import { hostRemote, hostRemoteSchedule, hostSessions, hostWorkspaces, injectAssociatedService } from '@dsh-claude-style/engine/host'
import { keptWorkspaceGroups } from '../../shared/sidebar-filter-groups'
import { installSidebarFilter } from '../../shared/sidebar-filter-feature'
import { scheduledSessionIds } from '../../shared/scheduled-sessions'
import { copy } from './copy'
import type { HostContext, HostFiber } from '@dsh-claude-style/engine/host'
import type { HostScheduleCatalogAnswer } from '@dsh-claude-style/contracts/schedule'
import type { FeatureUi } from '../../core/feature'
import type manifest from './auto-filter.manifest'

/**
 * The automated-tasks-only filter (D125): a clock button in the sidebar's
 * workspace header, immediately left of the unread-only envelope. While it is
 * on, the list keeps only the sessions an active scheduled task delivers to
 * (the sessions whose row carries the host's own clock mark, shared/scheduled-sessions.ts)
 * and only the workspaces that hold one; everything else is hidden in place.
 *
 * The host catalog is read once the host's schedule remote is ready, again
 * after every `schedule/changed`, and after a reconnect. The choice is
 * remembered in this browser, beside the other filters' own.
 */

/** The unread envelope's box: the clock button stands immediately left of it. */
const UNREAD_ACTIONS_SELECTOR = '.dsh-claude-unread-filter-actions'

/** The clock: the same 16px grid and 1px stroke as the host's own header icons. */
const AUTO_SVG = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="5.5"/><path d="M8 5v3.2l2.1 1.3"/></svg>'

/** The waits before a failed catalog read is asked again. */
const READ_RETRY_MS = [2000, 10000, 30000]

export function install(ctx: HostContext, ui: FeatureUi<typeof manifest>) {
  let disposed = false
  let kept = new Set<string>()
  let reads = 0
  let failures = 0
  let retry: ReturnType<typeof setTimeout> | null = null
  let scheduleFiber: HostFiber | null = null

  function schedule() {
    if (!disposed) ui.schedule?.()
  }

  function retryLater() {
    if (disposed || retry !== null || failures >= READ_RETRY_MS.length) return
    const wait = READ_RETRY_MS[failures]
    failures++
    retry = setTimeout(() => {
      retry = null
      loadCatalog()
    }, wait)
  }

  function loadCatalog() {
    const remote = hostRemoteSchedule(ctx)
    if (remote === null || typeof remote.catalog !== 'function') return
    const read = ++reads
    const accept = (answer: HostScheduleCatalogAnswer | null | undefined) => {
      if (disposed || read !== reads) return
      if (answer?.ok !== true || !Array.isArray(answer.value)) { retryLater(); return }
      failures = 0
      kept = scheduledSessionIds(answer.value)
      schedule()
    }
    const refuse = () => {
      if (!disposed && read === reads) retryLater()
    }
    try {
      Promise.resolve(remote.catalog()).then(accept, refuse)
    } catch {
      // A synchronous throw is a failed read: the retry asks again.
      refuse()
    }
  }

  /** The catalog changed or the connection came back: read it again from the start. */
  function reload() {
    failures = 0
    loadCatalog()
  }

  if (typeof ctx.inject === 'function') {
    scheduleFiber = injectAssociatedService(ctx, 'remote.schedule', 'dsh-claude-style-hb: schedule catalog', (scope) => {
      const remote = hostRemote(scope)
      let stopChanged: (() => void) | null = null
      if (typeof remote?.$on === 'function') {
        const off = remote.$on('schedule/changed', reload)
        if (typeof off === 'function') stopChanged = off
      }
      loadCatalog()
      return () => {
        if (stopChanged !== null) stopChanged()
      }
    })
  } else {
    loadCatalog()
  }
  const stopReset = ctx.on?.('connection/reset', reload) ?? null

  /** The sessions an active scheduled task delivers to. */
  const keepAuto = (id: string) => kept.has(id)

  const filter = installSidebarFilter({
    token: 'auto',
    storageKey: 'dsh-claude-style-hb.autoOnly',
    boxClassName: 'dsh-claude-auto-filter-actions',
    triggerClassName: 'dsh-claude-auto-filter-trigger',
    iconClassName: 'dsh-claude-auto-filter-icon',
    svg: AUTO_SVG,
    label: () => copy('autoOnly'),
    leftOf: UNREAD_ACTIONS_SELECTOR,
    keep: keepAuto,
    schedule,
    sources: () => [hostSessions(ctx)?.list, hostWorkspaces(ctx)?.list],
    groups: () => keptWorkspaceGroups(ctx, keepAuto),
  })

  ui.autoFilter = { sync: filter.pass, skipOnContentOnly: true }

  return () => {
    disposed = true
    if (retry !== null) clearTimeout(retry)
    if (scheduleFiber !== null && typeof scheduleFiber.dispose === 'function') scheduleFiber.dispose()
    if (stopReset !== null) stopReset()
    delete ui.autoFilter
    filter.dispose()
  }
}
