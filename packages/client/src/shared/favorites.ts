import { FAVORITES_SHOWN } from '@dsh-claude-style/contracts/favorites'
import type { HostSessionListSnapshot, HostWorkspaceListSnapshot } from '@dsh-claude-style/contracts/services'

/**
 * The favorites shelf's own arithmetic (D122): which ids it draws and what each
 * row says about its session. Kept apart from the feature so a spec can judge it
 * without a sidebar.
 */

export interface FavoritesSlice {
  /** The ids the shelf draws, at most the cap. */
  shown: string[]
  /** How many favorites the cap left out. */
  rest: number
}

/** The favorites a shelf draws: the first ones up to the cap, and how many are left over. */
export function favoritesSlice(ids: readonly string[]): FavoritesSlice {
  if (ids.length <= FAVORITES_SHOWN) return { shown: [...ids], rest: 0 }
  return { shown: ids.slice(0, FAVORITES_SHOWN), rest: ids.length - FAVORITES_SHOWN }
}

export interface FavoritesRow {
  id: string
  /** The session's own title, or its id when the host has no summary for it. */
  title: string
  /** The session is no longer in the host's list: the row is drawn grey and stands down. */
  missing: boolean
  /** The session sits in the archive set: the row is drawn grey and stands down. */
  archived: boolean
  /** The session is running right now. */
  running: boolean
  /** Whether a task can be handed to it: it still exists and is not archived. */
  live: boolean
}

/**
 * One row of the shelf. A session that left the host's list, or one the archive
 * holds, keeps its row but stands down: the reader can still see that it was a
 * favorite, and cannot reach or hand anything to it.
 */
export function favoritesRow(
  id: string,
  sessions: HostSessionListSnapshot | null,
  archivedIds: ReadonlySet<string> | null,
): FavoritesRow {
  const summary = sessions?.byId?.[id]
  const missing = summary === undefined
  const archived = archivedIds?.has(id) === true
  return {
    id,
    title: typeof summary?.displayTitle === 'string' && summary.displayTitle.trim() !== ''
      ? summary.displayTitle
      : id,
    missing,
    archived,
    running: summary?.running === true,
    live: !missing && !archived,
  }
}

/** The archived session ids as a set; a list that cannot be read is an empty set. */
export function archivedSet(workspaces: HostWorkspaceListSnapshot | null): ReadonlySet<string> {
  const ids = workspaces?.archivedSessionIds
  return new Set(Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string') : [])
}
