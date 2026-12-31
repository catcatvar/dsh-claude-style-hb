/**
 * The number the taskbar badge shows: how many sessions wait on the reader, taken
 * from the one status reading the cues already share. A session that finished
 * unread and also holds a prompt is still one session to answer.
 *
 * @capability taskbar-badge
 * @features taskbar-badge
 * @risk The taskbar reports more waiting sessions than exist — or none — so the reader cannot tell at a glance whether anything needs them.
 */
import { expect, test } from 'vitest'
import { attentionCount } from '@dsh-claude-style/client/pure'
import type { AttentionReading } from '@dsh-claude-style/client/pure'

function reading(patch: Partial<AttentionReading>): AttentionReading {
  return { pending: false, pendingKind: null, running: false, topLevel: true, unread: false, ...patch }
}

test('a page where nothing waits shows no badge', () => {
  expect(attentionCount(new Map())).toBe(0)
  expect(attentionCount(new Map([
    ['idle', reading({})],
    ['busy', reading({ running: true })],
  ]))).toBe(0)
})

test('a session that finished unread counts', () => {
  expect(attentionCount(new Map([
    ['done', reading({ unread: true })],
    ['idle', reading({})],
  ]))).toBe(1)
})

test('a session holding a prompt counts', () => {
  expect(attentionCount(new Map([
    ['waiting', reading({ pending: true })],
  ]))).toBe(1)
})

test('a session that both finished unread and holds a prompt counts once', () => {
  expect(attentionCount(new Map([
    ['both', reading({ unread: true, pending: true })],
  ]))).toBe(1)
})

test('every waiting session counts', () => {
  expect(attentionCount(new Map([
    ['done', reading({ unread: true })],
    ['asking', reading({ pending: true })],
    ['busy', reading({ running: true })],
    ['idle', reading({})],
  ]))).toBe(2)
})
