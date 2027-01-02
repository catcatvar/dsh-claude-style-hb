/**
 * The unread-only filter's grace (D124): a session that stops being unread stays
 * listed for a while, so opening it does not make its row vanish under the pointer.
 *
 * Kept apart from the feature so a spec can judge it without a host, a browser or a
 * clock of its own.
 */

/**
 * Whether one session's live status reads as unread for the filter (D124): the host
 * marks it finished and unread, or it is still running. A running conversation has
 * not been read to the end yet, so it belongs in the same list as the unread ones.
 */
export function unreadLike(status: { running?: boolean, completionUnread?: boolean } | null | undefined): boolean {
  return status?.completionUnread === true || status?.running === true
}

/**
 * The sessions to keep listed although they are no longer unread.
 *
 * `previous` is the unread set the last pass read and `current` the one this pass
 * reads: a session in the first and not the second has just stopped being unread and
 * takes `now` as its mark. A session that is unread again gives its mark up, and a
 * mark older than `holdMs` is dropped. A hold of zero keeps nothing, which is the
 * filter without its grace.
 */
export function nextHold(
  previous: ReadonlySet<string>,
  current: ReadonlySet<string>,
  held: ReadonlyMap<string, number>,
  now: number,
  holdMs: number,
): Map<string, number> {
  const next = new Map<string, number>()
  if (holdMs <= 0) return next
  for (const [id, at] of held) {
    if (current.has(id)) continue
    if (now - at < holdMs) next.set(id, at)
  }
  for (const id of previous) {
    if (current.has(id) || next.has(id)) continue
    next.set(id, now)
  }
  return next
}

/** Whether one session still rides the grace `holdMs` long after the moment it was marked. */
export function withinHold(held: ReadonlyMap<string, number>, id: string, now: number, holdMs: number): boolean {
  if (holdMs <= 0) return false
  const at = held.get(id)
  return at !== undefined && now - at < holdMs
}

/** The earliest moment one of the marks runs out, or null while none is held. */
export function nextExpiry(held: ReadonlyMap<string, number>, holdMs: number): number | null {
  if (holdMs <= 0) return null
  let soonest: number | null = null
  for (const at of held.values()) {
    const due = at + holdMs
    if (soonest === null || due < soonest) soonest = due
  }
  return soonest
}
