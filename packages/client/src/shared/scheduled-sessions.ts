import type { HostScheduleEntry } from '@dsh-claude-style/contracts/schedule'

/**
 * The sessions the automated-tasks filter keeps (D125): the sessions an active
 * scheduled task delivers to, the same sessions the host's own sidebar row
 * carries the clock mark for. A task that creates a fresh session on every run
 * has no single session row to keep; paused and ended tasks keep none.
 */
export function scheduledSessionIds(records: readonly HostScheduleEntry[] | null | undefined): Set<string> {
  const ids = new Set<string>()
  if (!Array.isArray(records)) return ids
  for (const record of records) {
    if (record?.status !== 'active') continue
    const target = record.target
    if (target?.kind === 'new') continue
    if (typeof target?.sessionId !== 'string' || target.sessionId === '') continue
    ids.add(target.sessionId)
  }
  return ids
}
