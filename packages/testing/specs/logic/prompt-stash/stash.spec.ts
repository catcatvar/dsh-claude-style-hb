/**
 * The stash keeps one session's drafts in the order they were put away, and hands the
 * newest back when the composer is empty.
 *
 * @capability prompt-stash
 * @features prompt-stash
 * @risk A draft put away twice fills the list with copies, an old draft is lost before the cap, or a list this browser cannot read stops the shortcut.
 */
import { expect, test } from 'vitest'
import { PROMPT_STASH_LIMIT, PROMPT_STASH_MAX } from '@dsh-claude-style/contracts/prompt'
import { readStash, stashDraft, takeAt, takeDraft } from '@dsh-claude-style/client/pure'

test('a draft goes to the front of an empty stash', () => {
  expect(stashDraft([], 'first')).toEqual(['first'])
})

test('a newer draft stands ahead of older ones', () => {
  expect(stashDraft(['first'], 'second')).toEqual(['second', 'first'])
})

test('putting the same draft away twice moves it up instead of copying it', () => {
  expect(stashDraft(['first', 'second'], 'second')).toEqual(['second', 'first'])
})

test('the list stops at the cap, dropping the oldest', () => {
  const full = Array.from({ length: PROMPT_STASH_LIMIT }, (_, index) => `draft ${index}`)
  const next = stashDraft(full, 'newest')
  expect(next.length).toBe(PROMPT_STASH_LIMIT)
  expect(next[0]).toBe('newest')
  expect(next.includes('newest')).toBe(true)
  expect(next.includes(full[PROMPT_STASH_LIMIT - 1]!)).toBe(false)
})

test('an empty or oversized draft is not stored', () => {
  expect(stashDraft(['kept'], '   ')).toEqual(['kept'])
  expect(stashDraft(['kept'], 'x'.repeat(PROMPT_STASH_MAX + 1))).toEqual(['kept'])
})

test('taking back hands the newest draft over and leaves the rest', () => {
  expect(takeDraft(['second', 'first'])).toEqual({ entries: ['first'], draft: 'second' })
  expect(takeDraft([])).toEqual({ entries: [], draft: null })
})

test('a listed draft is taken by the place it stood in', () => {
  expect(takeAt(['c', 'b', 'a'], 1)).toEqual({ entries: ['c', 'a'], draft: 'b' })
  expect(takeAt(['only'], 0)).toEqual({ entries: [], draft: 'only' })
})

test('a place the list no longer holds takes nothing and changes nothing', () => {
  expect(takeAt(['c', 'b'], 5)).toEqual({ entries: ['c', 'b'], draft: null })
  expect(takeAt(['c', 'b'], -1)).toEqual({ entries: ['c', 'b'], draft: null })
  expect(takeAt([], 0)).toEqual({ entries: [], draft: null })
})

test('a stored list is read back without copies or entries that are not texts', () => {
  expect(readStash(['a', 'b', 'a'])).toEqual(['a', 'b'])
  expect(readStash(['a', 3, null, '', 'b'])).toEqual(['a', 'b'])
  expect(readStash('a')).toEqual([])
  expect(readStash(undefined)).toEqual([])
})
