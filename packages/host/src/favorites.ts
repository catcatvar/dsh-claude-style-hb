/**
 * The favorites read route's own work (D122): the archive manager keeps its
 * favorites in its own storage file, and the sidebar shelf lists them. This half
 * only reads that file; nothing here writes it, and a file that is missing or
 * unreadable answers an empty list rather than failing the page.
 */
import { readFile } from 'node:fs/promises'
import { harnessPath } from '@dsh-claude-style/engine/node/harness-home'
import { normalizeFavoriteIds } from '@dsh-claude-style/contracts/favorites'
import { missing } from './paths.js'
import type { DshContext } from '@dsh-claude-style/engine/node/dsh'

/** The storage file the archive manager plugin keeps its favorites in. */
const FAVORITES_SEGMENTS = ['storages', 'archive_manager_favorites.json'] as const

/**
 * The favorite session ids as the archive manager stored them. A file that is
 * not there, or holds something this half cannot read, answers an empty list:
 * the shelf is then simply not drawn, and the rest of the sidebar is unaffected.
 */
export async function readFavoriteIds(ctx: DshContext): Promise<string[]> {
  let raw: string
  try {
    raw = await readFile(harnessPath(ctx, ...FAVORITES_SEGMENTS), 'utf8')
  } catch (error) {
    if (missing(error)) return []
    throw error
  }
  let document: unknown
  try {
    document = JSON.parse(raw)
  } catch (error) {
    // The favorites file belongs to another plugin; a format this half cannot read
    // is that plugin's business, and the shelf stands down (D122).
    console.warn('dsh-claude-style-hb: the favorites file could not be read as JSON:', error)
    return []
  }
  const global = (document as { global?: { favoriteSessionIds?: unknown } } | null)?.global
  return normalizeFavoriteIds(global?.favoriteSessionIds)
}
