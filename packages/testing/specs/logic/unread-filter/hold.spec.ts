/**
 * The unread-only filter keeps a session listed for a while after it stops being
 * unread, so opening a session does not make its row vanish under the pointer.
 *
 * @capability unread-filter
 * @features unread-filter
 * @risk A session opened under the filter disappears at once, or one that is unread again is held back from the list, or a stale mark pins a read session there forever.
 */
import { expect, test } from 'vitest'
import { nextExpiry, nextHold, unreadLike, withinHold } from '@dsh-claude-style/client/pure'

const MINUTE = 60_000

function hold(entries: [string, number][] = []) {
  return new Map<string, number>(entries)
}

test('a session that stops being unread takes the moment it did', () => {
  const next = nextHold(new Set(['a', 'b']), new Set(['a']), hold(), 1_000, 3 * MINUTE)
  expect([...next]).toEqual([['b', 1_000]])
})

test('a mark inside the grace is kept and one past it is dropped', () => {
  const next = nextHold(new Set(), new Set(), hold([['a', 0], ['b', 2 * MINUTE]]), 3 * MINUTE, 3 * MINUTE)
  expect([...next]).toEqual([['b', 2 * MINUTE]])
})

test('a session that is unread again gives its mark up', () => {
  const next = nextHold(new Set(['a']), new Set(['a']), hold([['a', 0]]), MINUTE, 3 * MINUTE)
  expect(next.size).toBe(0)
})

test('a hold of zero keeps nothing, which is the filter without its grace', () => {
  expect(nextHold(new Set(['a']), new Set(), hold([['a', 0]]), MINUTE, 0).size).toBe(0)
  expect(withinHold(hold([['a', 0]]), 'a', MINUTE, 0)).toBe(false)
  expect(nextExpiry(hold([['a', 0]]), 0)).toBeNull()
})

test('a held session reads as kept until its mark runs out', () => {
  const held = hold([['a', 0]])
  expect(withinHold(held, 'a', 2 * MINUTE, 3 * MINUTE)).toBe(true)
  expect(withinHold(held, 'a', 3 * MINUTE, 3 * MINUTE)).toBe(false)
  expect(withinHold(held, 'b', MINUTE, 3 * MINUTE)).toBe(false)
})

test('the next expiry is the earliest mark that runs out', () => {
  expect(nextExpiry(hold([['a', 0], ['b', 5 * MINUTE]]), 3 * MINUTE)).toBe(3 * MINUTE)
  expect(nextExpiry(hold(), 3 * MINUTE)).toBeNull()
})

test('a running session reads as unread, whether or not it finished one', () => {
  expect(unreadLike({ running: true })).toBe(true)
  expect(unreadLike({ completionUnread: true })).toBe(true)
  expect(unreadLike({ running: true, completionUnread: true })).toBe(true)
  expect(unreadLike({ running: false, completionUnread: false })).toBe(false)
  expect(unreadLike({})).toBe(false)
  expect(unreadLike(null)).toBe(false)
  expect(unreadLike(undefined)).toBe(false)
})
