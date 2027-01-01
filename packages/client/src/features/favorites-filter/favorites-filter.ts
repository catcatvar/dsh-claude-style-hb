import { hostSessions, hostSnapshot } from '@dsh-claude-style/engine/host'
import { createFavoritesSource } from '../../shared/favorites-source'
import { BELL_ACTIONS_SELECTOR, installSidebarFilter } from '../../shared/sidebar-filter-feature'
import { copy } from './copy'
import type { HostContext } from '@dsh-claude-style/engine/host'
import type { FeatureUi } from '../../core/feature'
import type manifest from './favorites-filter.manifest'

/**
 * The favorites-only filter (D123): a star in the sidebar's workspace header,
 * left of the date-view bell. While it is on, the list keeps only the favorite
 * sessions (and blank sessions, which the host shows as a fresh conversation)
 * and only the workspaces that hold one; everything else is hidden in place.
 *
 * The rows stay the host's own nodes: the filter only marks them hidden, so
 * selection, menus, drag and the host's own views keep working. The choice is
 * remembered in this browser, as the archive manager remembers its own.
 */

/** The star: the same 16px grid and 1px stroke as the host's own header icons. */
const STAR_SVG = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2.1l1.86 3.77 4.16.6-3.01 2.94.71 4.14L8 11.5l-3.72 2.05.71-4.14-3.01-2.94 4.16-.6z"/></svg>'

export function install(ctx: HostContext, ui: FeatureUi<typeof manifest>) {
  const source = createFavoritesSource(ctx)
  const sessions = hostSessions(ctx)
  let disposed = false
  function schedule() {
    if (!disposed) ui.schedule?.()
  }

  const filter = installSidebarFilter({
    token: 'favorites',
    storageKey: 'dsh-claude-style-hb.favoritesOnly',
    boxClassName: 'dsh-claude-favorites-filter-actions',
    triggerClassName: 'dsh-claude-favorites-filter-trigger',
    iconClassName: 'dsh-claude-favorites-filter-icon',
    svg: STAR_SVG,
    label: copy('favoritesOnly'),
    leftOf: BELL_ACTIONS_SELECTOR,
    keep: (id) => {
      const favorites = new Set(source.ids())
      return favorites.has(id) || hostSnapshot(sessions?.list)?.byId?.[id]?.blank === true
    },
    schedule,
    follow: () => [source.subscribe(schedule), ...(sessions === null ? [] : [sessions.list.subscribe(schedule)])],
  })

  ui.favoritesFilter = { sync: filter.pass, skipOnContentOnly: true }

  return () => {
    disposed = true
    delete ui.favoritesFilter
    filter.dispose()
    source.dispose()
  }
}
