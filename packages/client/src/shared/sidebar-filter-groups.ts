import { isNonPrimarySessionOrigin } from '@dsh-claude-style/contracts/services'
import { hostSessions, hostWorkspaces, hostWorkspaceView, hostSnapshot } from '@dsh-claude-style/engine/host'
import { workspaceGroupsHolding } from './workspace-groups'
import type { HostContext } from '@dsh-claude-style/engine/host'

/**
 * The workspace groups that hold a kept session while a sidebar filter is on,
 * by the filter's own rule (D126). A collapsed workspace renders none of its
 * session rows and a workspace behind its watermark renders only some, so a
 * group section cannot be judged by the page rows alone: the host's session
 * list and workspace list say which sessions each workspace accounts for.
 *
 * Only sessions the host would draw in the tree count: primary sessions that
 * are neither blank placeholders nor archived. Returns null while the host's
 * lists have not answered; the page rows alone decide then.
 */
export function keptWorkspaceGroups(ctx: HostContext, keep: (id: string) => boolean): ReadonlySet<string> | null {
  const sessions = hostSnapshot(hostSessions(ctx)?.list)
  if (sessions === null || !Array.isArray(sessions.ids)) return null
  const workspaces = hostSnapshot(hostWorkspaces(ctx)?.list)
  if (workspaces === null || workspaces.phase === 'pending' || !Array.isArray(workspaces.items)) return null
  const archived = new Set(workspaces.archivedSessionIds ?? [])
  const kept = new Set<string>()
  for (const id of sessions.ids) {
    const summary = sessions.byId?.[id]
    if (summary === undefined || summary === null) continue
    if (isNonPrimarySessionOrigin(summary.origin)) continue
    if (summary.blank === true || archived.has(id)) continue
    if (keep(id)) kept.add(id)
  }
  const view = hostWorkspaceView(ctx)
  const nested = view !== null && view.getSnapshot().groupBy === 'workspace-tree'
  return workspaceGroupsHolding(workspaces.items, kept, nested)
}
