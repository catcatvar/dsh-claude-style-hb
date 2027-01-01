/**
 * Which workspace rows carry a running conversation's mark.
 *
 * The host renders a workspace's session rows only while that workspace stands
 * open (ui-workspace drops them from the grouped tree otherwise), so a running
 * session inside a closed workspace leaves nothing on the page to read. The
 * answer comes from the host's own lists instead: the sessions each workspace
 * accounts, and every session running now. Under the workspace-tree grouping a
 * workspace may sit inside another by its directory, and a closed parent hides
 * its child workspaces too, so a running session marks every ancestor on the
 * way up. A session no workspace accounts stands in the host's ungrouped
 * bucket, whose key is the empty string.
 */
import { workspaceGroupsHolding } from '../../shared/workspace-groups'
import type { WorkspaceSessions } from '../../shared/workspace-groups'

/** One workspace as the mark reads it: the host's id, its directory, and its sessions. */
export type RunningWorkspace = WorkspaceSessions

/**
 * @param workspaces - the host's Workspace list, each with the sessions it accounts.
 * @param running - the sessions running right now, subagent sessions left out.
 * @param nested - whether the host groups the list as a workspace tree.
 * @returns the workspace ids whose row carries the mark, and '' for the ungrouped bucket.
 */
export function runningWorkspaces(workspaces: readonly RunningWorkspace[], running: ReadonlySet<string>, nested: boolean): Set<string> {
  return workspaceGroupsHolding(workspaces, running, nested)
}
