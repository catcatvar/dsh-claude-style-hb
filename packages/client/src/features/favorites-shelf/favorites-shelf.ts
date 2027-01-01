import { FAVORITES_PATH } from '@dsh-claude-style/contracts/routes'
import { FAVORITES_DISPATCH_SEND, normalizeFavoriteIds } from '@dsh-claude-style/contracts/favorites'
import { buildElement } from '@dsh-claude-style/engine/dom'
import { cacheFirstMatch } from '@dsh-claude-style/engine/host'
import { readHostJson } from '@dsh-claude-style/engine/resource'
import { hostContextMenus, hostConversation, hostSessions, hostSessionStatus, hostSnapshot, hostUiWorkspace, hostWorkspaces } from '@dsh-claude-style/engine/host'
import { QUIET_ATTR, SIDEBAR_RUNNING_TITLE_ATTR, SIDEBAR_STATUS_ATTR, STAMPED_PART_ATTR } from '../../constants'
import { readPrefs } from '../../core/prefs'
import { archivedSet, favoritesRow, favoritesSlice } from '../../shared/favorites'
import { seedDraft } from '../../shared/composer-draft'
import { createHostToast } from '../../shared/host-toast'
import { copy } from './copy'
import type { HostSessionListSnapshot, HostSessionStatusSnapshot } from '@dsh-claude-style/contracts/services'
import type { HostContext } from '@dsh-claude-style/engine/host'
import type { FeatureUi } from '../../core/feature'
import type manifest from './favorites-shelf.manifest'

/** The sidebar's own tree container: the shelf stands above the workspace list inside it (D122). */
const treeBody = cacheFirstMatch<HTMLElement>('[data-dsh-claude-part~="tree-body"]')
/** How often the favorites file is re-read while the page is in front (D122). */
const REFRESH_MS = 10_000

/**
 * The favorites shelf (D122): a section of the skin's own, above the workspace
 * list, listing the sessions the archive manager marked as favorites. Clicking a
 * row opens that session; the row's own input hands a task to it without
 * switching away from the session on screen.
 *
 * The shelf draws its own rows: the host's session rows are React's, and a copy
 * of one would lose its selection, menu and navigation. Everything the reader
 * can do to a favorite goes through the host's own services.
 */
export function install(ctx: HostContext, ui: FeatureUi<typeof manifest>) {
  let disposed = false
  let favorites: string[] = []
  /** The row whose task input is open; null when none is. */
  let openId: string | null = null
  /** The row whose input should take focus the next time it is drawn. */
  let focusId: string | null = null
  let collapsed = false
  /** The text typed into each row's input, kept across re-renders. */
  const drafts = new Map<string, string>()
  let shelf: HTMLElement | null = null
  /** The last drawn state, so a pass that changes nothing leaves the DOM alone. */
  let signature = ''
  const stops: (() => void)[] = []
  const toast = createHostToast()

  function schedule() {
    if (!disposed) ui.schedule?.()
  }

  function openSession(id: string) {
    const workspace = hostUiWorkspace(ctx)
    if (workspace === null || typeof workspace.openSession !== 'function') throw new Error('favorites-shelf: host uiWorkspace.openSession is unavailable')
    workspace.openSession(id)
  }

  /**
   * Hand a task to one favorite (D122). The task goes into that session's own
   * composer through the host's services, and the draft is read back afterwards:
   * a host that never bound that composer answers with the reader's text still
   * in this row's input, so the task is not reported as sent.
   */
  async function dispatch(id: string, text: string): Promise<boolean> {
    const trimmed = text.trim()
    if (trimmed === '') return false
    const wantSend = readPrefs().favoritesDispatch === FAVORITES_DISPATCH_SEND
    const binding = hostSessions(ctx)?.binding(id)
    const conversation = binding === undefined || binding === null ? null : hostConversation(binding.ctx)
    if (binding !== undefined && binding !== null && conversation !== null) {
      const input = conversation.input.for(binding.ctx)
      input.setDraft(trimmed)
      const landed = input.state.getSnapshot().draft === trimmed
      if (landed && wantSend && typeof input.actions?.submit === 'function') {
        input.actions.submit()
        return true
      }
      if (landed && !wantSend) return true
    }
    // The target session has no composer on the page: open it and fill its draft,
    // leaving the reader to press send. The task is never lost on the way.
    openSession(id)
    try {
      await seedDraft(ctx, id, trimmed, false)
      toast.show({ text: copy('favoritesDraftOnly') })
      return true
    } catch (error) {
      console.warn('favorites-shelf: the task could not be handed to the session', error)
      return false
    }
  }

  function renderRows(
    list: HTMLElement,
    sessions: ReturnType<typeof hostSnapshot<HostSessionListSnapshot>>,
    archived: ReadonlySet<string>,
    status: ReturnType<typeof hostSnapshot<HostSessionStatusSnapshot>>,
  ) {
    const { shown, rest } = favoritesSlice(favorites)
    for (const id of shown) {
      const row = favoritesRow(id, sessions, archived)
      const running = status?.get(id)?.running === true || row.running
      const item = buildElement('div', 'dsh-claude-fav-row')
      item.setAttribute('data-dsh-claude-fav-row', id)
      item.setAttribute('data-live', row.live ? 'true' : 'false')
      item.setAttribute('data-archived', row.archived ? 'true' : 'false')
      item.setAttribute('data-missing', row.missing ? 'true' : 'false')
      // The row plays the host session row's part here (D101, D122): the socket
      // the skin's own session-row rules read, so height, type, hover plate and
      // status seat come from those rules instead of a second copy of them.
      item.setAttribute(STAMPED_PART_ATTR, 'session-row')
      item.setAttribute(SIDEBAR_STATUS_ATTR, running ? 'active' : 'idle')
      if (running) item.setAttribute(SIDEBAR_RUNNING_TITLE_ATTR, '')
      // The row's own menu is the shell's: the contributions registered for a
      // session target — the archive manager's favorite toggle and archive among
      // them — so a favorite is managed here exactly as it is in its project.
      item.addEventListener('contextmenu', (event) => {
        const menus = hostContextMenus(ctx)
        if (menus === null) return
        event.preventDefault()
        event.stopPropagation()
        menus.open({ kind: 'session', value: { sessionId: id, displayTitle: row.title } }, { x: event.clientX, y: event.clientY })
        // The menu can take the favorite away: re-read the list once it closes,
        // so the row leaves at once instead of at the next minute's refresh.
        const active = menus.active
        if (typeof active?.subscribe !== 'function') return
        let stop: (() => void) | null = null
        const release = () => {
          stop?.()
          stop = null
        }
        stop = active.subscribe(() => {
          if (active.getSnapshot() !== null) return
          release()
          void refreshFavorites()
        })
        stops.push(release)
      })

      const slot = buildElement('span', 'dsh-claude-fav-slot')
      slot.setAttribute(STAMPED_PART_ATTR, 'row-slot')
      if (running) {
        const dot = buildElement('span', 'dsh-claude-fav-dot')
        dot.setAttribute('data-state', 'ongoing')
        dot.setAttribute(STAMPED_PART_ATTR, 'state-spinner')
        slot.appendChild(dot)
      }
      item.appendChild(slot)

      const open = buildElement('button', 'dsh-claude-fav-open', row.title)
      open.setAttribute(STAMPED_PART_ATTR, 'row-title')
      open.type = 'button'
      open.disabled = !row.live
      open.setAttribute('aria-label', row.live ? copy('favoritesTitle') : copy('favoritesUnavailable'))
      if (row.live) open.addEventListener('click', () => { openSession(id) })
      item.appendChild(open)

      const act = buildElement('button', 'dsh-claude-fav-act', copy('favoritesDispatch'))
      act.type = 'button'
      act.disabled = !row.live
      act.addEventListener('click', () => {
        openId = openId === id ? null : id
        if (openId === id) focusId = id
        schedule()
      })
      item.appendChild(act)

      if (openId === id) {
        const input = buildElement('textarea', 'dsh-claude-fav-input')
        input.setAttribute('placeholder', copy('favoritesPlaceholder'))
        input.value = drafts.get(id) ?? ''
        input.addEventListener('input', () => { drafts.set(id, input.value) })
        input.addEventListener('keydown', (event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            openId = null
            schedule()
            return
          }
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault()
            const text = input.value
            if (text.trim() === '') return
            void dispatch(id, text).then((sent) => {
              if (sent) {
                drafts.delete(id)
                openId = null
                schedule()
              }
            })
          }
        })
        item.appendChild(input)
        if (focusId === id) {
          focusId = null
          requestAnimationFrame(() => { input.focus() })
        }
      }

      list.appendChild(item)
    }
    if (rest > 0) {
      const more = buildElement('div', 'dsh-claude-fav-more', copy('favoritesMore', { n: rest }))
      list.appendChild(more)
    }
  }

  function render(): void {
    if (shelf === null) return
    if (favorites.length === 0) {
      if (shelf.isConnected) shelf.remove()
      signature = ''
      return
    }
    const container = treeBody()
    if (container === null) return
    const sessions = hostSnapshot(hostSessions(ctx)?.list)
    const archived = archivedSet(hostSnapshot(hostWorkspaces(ctx)?.list))
    const status = hostSnapshot(hostSessionStatus(ctx))
    const rows = favoritesSlice(favorites).shown.map(id => favoritesRow(id, sessions, archived))
    const live = rows.map(row => `${row.id}|${row.title}|${row.live}|${row.running}|${status?.get(row.id)?.running === true}`).join(';')
    const next = `${favorites.length}|${collapsed}|${openId ?? ''}|${live}`
    if (next === signature && shelf.parentElement === container) return
    signature = next
    if (shelf.parentElement !== container || container.firstElementChild !== shelf) {
      container.insertBefore(shelf, container.firstChild)
    }
    shelf.replaceChildren()
    shelf.setAttribute('data-collapsed', collapsed ? 'true' : 'false')

    const header = buildElement('div', 'dsh-claude-fav-head')
    header.setAttribute('role', 'button')
    header.setAttribute('tabindex', '0')
    header.setAttribute('aria-expanded', collapsed ? 'false' : 'true')
    header.appendChild(buildElement('span', 'dsh-claude-fav-chevron', collapsed ? '▸' : '▾'))
    header.appendChild(buildElement('span', 'dsh-claude-fav-title', copy('favoritesTitle')))
    header.appendChild(buildElement('span', 'dsh-claude-fav-count', String(favorites.length)))
    const toggle = () => {
      collapsed = !collapsed
      schedule()
    }
    header.addEventListener('click', toggle)
    header.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        toggle()
      }
    })
    shelf.appendChild(header)

    if (!collapsed) {
      const list = buildElement('div', 'dsh-claude-fav-list')
      renderRows(list, sessions, archived, status)
      shelf.appendChild(list)
    }
  }

  async function refreshFavorites(): Promise<void> {
    let ids: string[] = []
    try {
      const answer = await readHostJson(FAVORITES_PATH)
      if (answer !== null && Array.isArray(answer.sessionIds)) ids = normalizeFavoriteIds(answer.sessionIds)
    } catch (error) {
      // The favorites file belongs to another plugin; when it cannot be read the
      // shelf stands down rather than reporting to the reader (D122).
      console.warn('favorites-shelf: the favorites could not be read', error)
    }
    if (disposed) return
    favorites = ids
    schedule()
  }

  if (shelf === null) {
    shelf = buildElement('section', 'dsh-claude-fav-shelf')
    shelf.setAttribute('data-dsh-claude-fav-shelf', '')
    shelf.setAttribute('role', 'group')
    shelf.setAttribute('aria-label', copy('favoritesTitle'))
    // The skin's own writes carry the quiet mark: the scheduler's page-wide
    // observer hears them and must not read them as a change of its own (D40).
    shelf.setAttribute(QUIET_ATTR, '')
  }

  const sessions = hostSessions(ctx)
  if (sessions !== null) stops.push(sessions.list.subscribe(() => schedule()))
  const workspaces = hostWorkspaces(ctx)
  if (workspaces !== null) stops.push(workspaces.list.subscribe(() => schedule()))
  const status = hostSessionStatus(ctx)
  if (status !== null) stops.push(status.subscribe(() => schedule()))

  const onVisibility = () => { if (document.visibilityState === 'visible') void refreshFavorites() }
  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('focus', onVisibility)
  const timer = window.setInterval(() => {
    if (document.visibilityState === 'visible') void refreshFavorites()
  }, REFRESH_MS)

  // The archive manager's favorite toggle lives in the host's own session menu:
  // the menu closes once the choice is made, and the list is read again right
  // then, so a favorite added from a project row is on the shelf at once.
  const menuSource = hostContextMenus(ctx)?.active
  if (typeof menuSource?.subscribe === 'function') {
    let open = menuSource.getSnapshot() !== null
    const stop = menuSource.subscribe(() => {
      const nowOpen = menuSource.getSnapshot() !== null
      if (open && !nowOpen) void refreshFavorites()
      open = nowOpen
    })
    stops.push(stop)
  }

  void refreshFavorites()

  ui.favoritesShelf = {
    sync: render,
    skipOnContentOnly: true,
  }

  return () => {
    disposed = true
    for (const stop of stops) stop()
    document.removeEventListener('visibilitychange', onVisibility)
    window.removeEventListener('focus', onVisibility)
    window.clearInterval(timer)
    shelf?.remove()
    toast.dispose()
    shelf = null
    delete ui.favoritesShelf
  }
}
