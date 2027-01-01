/**
 * The automated-tasks filter keeps exactly the sessions an active scheduled
 * task delivers to: tasks targeted at one existing session, tasks whose first
 * delivery creates their one session, and no paused, ended or fresh-session
 * tasks.
 *
 * @capability auto-filter
 * @features auto-filter
 * @risk A session with no active task stays in the list, or a session with a running task disappears.
 */
import { expect, test } from 'vitest'
import { scheduledSessionIds } from '@dsh-claude-style/client/pure'
import type { HostScheduleEntry } from '@dsh-claude-style/contracts/schedule'

const task = (status: string, target: HostScheduleEntry['target']): HostScheduleEntry => ({ status, target })

test('an active task targeting a session keeps that session', () => {
  const ids = scheduledSessionIds([task('active', { kind: 'session', sessionId: 'a' })])
  expect([...ids]).toEqual(['a'])
})

test('an active task whose first delivery creates its one session keeps the reserved session', () => {
  const ids = scheduledSessionIds([task('active', { kind: 'new_once', sessionId: 'b' })])
  expect([...ids]).toEqual(['b'])
})

test('paused and ended tasks keep nothing', () => {
  const ids = scheduledSessionIds([
    task('paused', { kind: 'session', sessionId: 'a' }),
    task('ended', { kind: 'session', sessionId: 'b' }),
  ])
  expect(ids.size).toBe(0)
})

test('a task that creates a fresh session every run keeps no existing row', () => {
  expect(scheduledSessionIds([task('active', { kind: 'new' })]).size).toBe(0)
})

test('a missing catalog reads as nothing kept', () => {
  expect(scheduledSessionIds(null).size).toBe(0)
  expect(scheduledSessionIds(undefined).size).toBe(0)
})
