/**
 * The favorites shelf's shared contract (D122): how many favorites the shelf draws,
 * how a task is dispatched, and the shape the read route answers with.
 */

/** Most favorites the shelf draws; the rest are counted, not listed. */
export const FAVORITES_SHOWN = 30

/** Most ids the read route answers; a longer list is not a favorites list. */
export const FAVORITES_READ_MAX = 1000

/** Send the task straight into the favorite's session. */
export const FAVORITES_DISPATCH_SEND = 'send'
/** Only fill the favorite's draft, leaving the reader to press send. */
export const FAVORITES_DISPATCH_DRAFT = 'draft'
export const FAVORITES_DISPATCHES = [FAVORITES_DISPATCH_SEND, FAVORITES_DISPATCH_DRAFT] as const
export type FavoritesDispatch = typeof FAVORITES_DISPATCHES[number]

/**
 * The session ids the read route answers: trimmed, non-empty, deduplicated in the
 * order the favorites file kept them, and capped at the read limit. Anything that
 * is not a list of texts reads as empty.
 */
export function normalizeFavoriteIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  const out: string[] = []
  const seen = new Set<string>()
  for (const entry of raw) {
    if (typeof entry !== 'string') continue
    const id = entry.trim()
    if (id === '' || seen.has(id)) continue
    seen.add(id)
    out.push(id)
    if (out.length === FAVORITES_READ_MAX) break
  }
  return out
}

/** What the favorites read route answers. */
export interface FavoritesAnswer {
  sessionIds: string[]
}
