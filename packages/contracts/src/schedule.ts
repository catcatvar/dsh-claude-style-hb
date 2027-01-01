/** Host `remote.schedule` contract, read from the host build (D3, D125). */

/** One scheduled task the host's task catalog lists (`schedule/catalog`): whether it runs, and where each delivery goes. */
export interface HostScheduleEntry {
  status?: string
  target?: { kind?: string, sessionId?: string }
}

/** What `remote.schedule.catalog()` answers: every task the host holds. */
export interface HostScheduleCatalogAnswer {
  ok?: boolean
  value?: HostScheduleEntry[]
}

/** The host's scheduled-task remote (`remote:schedule`): the read the automated-tasks filter makes. */
export interface HostScheduleRemote {
  catalog?: () => Promise<HostScheduleCatalogAnswer>
}
