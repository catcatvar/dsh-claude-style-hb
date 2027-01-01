import { FAVORITES_PATH } from '@dsh-claude-style/contracts/routes'
import { normalizeFavoriteIds } from '@dsh-claude-style/contracts/favorites'
import { readHostJson } from '@dsh-claude-style/engine/resource'
import { hostContextMenus } from '@dsh-claude-style/engine/host'
import type { HostContext } from '@dsh-claude-style/engine/host'

/**
 * The favorites list the archive manager stores, read through the host half's
 * route (D122, D123). Both the shelf and the sidebar's favorites-only filter
 * show the same list, so the way it is read, refreshed and followed lives here
 * once instead of in each feature.
 *
 * The favorites file belongs to another plugin and has no change event, so the
 * list is re-read on a short interval while the page is in front, whenever the
 * page comes back into view or focus, and right after a session menu closes
 * (the archive manager's favorite toggle lives in that menu).
 */
export interface FavoritesSource {
  /** The ids as last read; empty until the first answer. */
  ids(): readonly string[]
  /** Read the favorites again; answers once the ids are stored. */
  refresh(): Promise<void>
  /** Hear each change of the list; answers the function that stops hearing. */
  subscribe(listener: () => void): () => void
  dispose(): void
}

/** How often the favorites file is re-read while the page is in front (D122). */
const REFRESH_MS = 10_000

export function createFavoritesSource(ctx: HostContext): FavoritesSource {
  let ids: string[] = []
  let disposed = false
  const listeners = new Set<() => void>()
  const stops: (() => void)[] = []

  function publish(next: string[]) {
    ids = next
    for (const listener of [...listeners]) listener()
  }

  async function refresh(): Promise<void> {
    let next: string[] = []
    try {
      const answer = await readHostJson(FAVORITES_PATH)
      if (answer !== null && Array.isArray(answer.sessionIds)) next = normalizeFavoriteIds(answer.sessionIds)
    } catch (error) {
      // The favorites file belongs to another plugin; when it cannot be read the
      // list stands empty rather than reporting to the reader (D122).
      console.warn('favorites: the favorites could not be read', error)
    }
    if (disposed) return
    publish(next)
  }

  const onVisibility = () => { if (document.visibilityState === 'visible') void refresh() }
  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('focus', onVisibility)
  const timer = window.setInterval(() => {
    if (document.visibilityState === 'visible') void refresh()
  }, REFRESH_MS)

  // The archive manager's favorite toggle lives in the host's own session menu:
  // the menu closes once the choice is made, and the list is read again right
  // then, so a favorite added from a project row shows up at once.
  const menuSource = hostContextMenus(ctx)?.active
  if (typeof menuSource?.subscribe === 'function') {
    let open = menuSource.getSnapshot() !== null
    stops.push(menuSource.subscribe(() => {
      const nowOpen = menuSource.getSnapshot() !== null
      if (open && !nowOpen) void refresh()
      open = nowOpen
    }))
  }

  void refresh()

  return {
    ids: () => ids,
    refresh,
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    dispose() {
      if (disposed) return
      disposed = true
      for (const stop of stops) stop()
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('focus', onVisibility)
      window.clearInterval(timer)
      listeners.clear()
    },
  }
}
