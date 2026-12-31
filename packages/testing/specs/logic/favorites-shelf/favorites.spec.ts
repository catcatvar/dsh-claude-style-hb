/**
 * The favorites shelf draws the favorite ids the archive manager stored, greys out
 * the ones that can no longer be reached, and stops at the cap.
 *
 * @capability favorites-shelf
 * @features favorites-shelf
 * @risk A stored list with copies or blanks fills the shelf, a capped list hides favorites without saying so, or an archived favorite stays clickable.
 */
import { expect, test } from 'vitest'
import { FAVORITES_READ_MAX, FAVORITES_SHOWN, normalizeFavoriteIds } from '@dsh-claude-style/contracts/favorites'
import { archivedSet, favoritesRow, favoritesSlice } from '@dsh-claude-style/client/pure'
import type { HostSessionListSnapshot, HostWorkspaceListSnapshot } from '@dsh-claude-style/contracts/services'

const session = (id: string, displayTitle: string, running = false) => ({ id, displayTitle, updatedAt: 0, running })

function sessionsOf(...rows: ReturnType<typeof session>[]): HostSessionListSnapshot {
  return { ids: rows.map(row => row.id), byId: Object.fromEntries(rows.map(row => [row.id, row])), projectionsBySession: {} }
}

test('ids are trimmed, deduplicated and kept in stored order', () => {
  expect(normalizeFavoriteIds([' a ', 'b', 'a', '', '  '])).toEqual(['a', 'b'])
})

test('anything that is not a list of texts reads as empty', () => {
  expect(normalizeFavoriteIds('a')).toEqual([])
  expect(normalizeFavoriteIds(undefined)).toEqual([])
  expect(normalizeFavoriteIds([1, null, {}, 'a'])).toEqual(['a'])
})

test('the read stops at its own limit', () => {
  const many = Array.from({ length: FAVORITES_READ_MAX + 10 }, (_, index) => `session-${index}`)
  expect(normalizeFavoriteIds(many).length).toBe(FAVORITES_READ_MAX)
})

test('the shelf draws the first favorites up to the cap and counts the rest', () => {
  const ids = Array.from({ length: FAVORITES_SHOWN + 5 }, (_, index) => `s${index}`)
  const slice = favoritesSlice(ids)
  expect(slice.shown.length).toBe(FAVORITES_SHOWN)
  expect(slice.rest).toBe(5)
})

test('a list at or under the cap has nothing left over', () => {
  expect(favoritesSlice(['a', 'b'])).toEqual({ shown: ['a', 'b'], rest: 0 })
})

test('a row reads its title from the host summary and falls back to its id', () => {
  const sessions = sessionsOf(session('a', '我的会话'))
  expect(favoritesRow('a', sessions, null).title).toBe('我的会话')
  expect(favoritesRow('missing', sessions, null).title).toBe('missing')
})

test('a session that left the host list is greyed out and cannot be reached', () => {
  const row = favoritesRow('gone', sessionsOf(), null)
  expect(row.missing).toBe(true)
  expect(row.live).toBe(false)
})

test('an archived favorite is greyed out and cannot be reached', () => {
  const row = favoritesRow('a', sessionsOf(session('a', 'A')), new Set(['a']))
  expect(row.archived).toBe(true)
  expect(row.live).toBe(false)
})

test('a live favorite is reachable and carries its running state', () => {
  const row = favoritesRow('a', sessionsOf(session('a', 'A', true)), new Set())
  expect(row).toMatchObject({ live: true, running: true, archived: false, missing: false })
})

test('a workspace list that cannot be read yields no archived ids', () => {
  expect(archivedSet(null).size).toBe(0)
  const broken = { items: [], archivedSessionIds: [1, 'a', 'a'] } as unknown as HostWorkspaceListSnapshot
  expect([...archivedSet(broken)]).toEqual(['a'])
})
