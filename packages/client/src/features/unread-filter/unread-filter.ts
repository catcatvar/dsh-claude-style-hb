import { hostSessions, hostSessionStatus, hostSnapshot, hostWorkspaces } from '@dsh-claude-style/engine/host'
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
  function schedule() {
    if (!disposed) ui.schedule?.()
  }

  /** The host's own unread mark: finished unread, or a blank placeholder row. */
  const keepUnread = (id: string) => {
    const live = hostSnapshot(hostSessionStatus(ctx))
    const status = live?.get(id)
    const summary = hostSnapshot(hostSessions(ctx)?.list)?.byId?.[id]
    return status?.completionUnread === true || summary?.blank === true
  }

  const filter = installSidebarFilter({
    token: 'unread',
    storageKey: 'dsh-claude-style-hb.unreadOnly',
    boxClassName: 'dsh-claude-unread-filter-actions',
    triggerClassName: 'dsh-claude-unread-filter-trigger',
    iconClassName: 'dsh-claude-unread-filter-icon',
    svg: UNREAD_SVG,
    label: copy('unreadOnly'),
    leftOf: FAVORITES_ACTIONS_SELECTOR,
    keep: keepUnread,
    schedule,
    sources: () => [hostSessionStatus(ctx), hostSessions(ctx)?.list, hostWorkspaces(ctx)?.list],
    groups: () => keptWorkspaceGroups(ctx, keepUnread),
  })

  ui.unreadFilter = { sync: filter.pass, skipOnContentOnly: true }

  return () => {
    disposed = true
    delete ui.unreadFilter
    filter.dispose()
  }
}
