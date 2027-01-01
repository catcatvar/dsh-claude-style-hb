import { SESSION_ROW_KEY_ATTRIBUTE, SESSION_ROW_SELECTOR, SIDEBAR_SLOT_SELECTOR } from '@dsh-claude-style/contracts/dom'
import { observeMatches } from '@dsh-claude-style/engine/bus'
import { setAttributeIfChanged } from '@dsh-claude-style/engine/dom'
import { cacheFirstMatch, hostSessions, hostSnapshot } from '@dsh-claude-style/engine/host'
import { createFavoritesSource } from '../../shared/favorites-source'
import { buildHeaderAction, createHeaderSeat, findSectionHeader, SECTION_ACTIONS_SELECTOR, SECTION_HEADER_SELECTOR } from '../../shared/section-header'
import { watchSidebar } from '../../shared/sidebar-watch'
import { copy } from './copy'
import type { HostContext } from '@dsh-claude-style/engine/host'
import type { FeatureUi } from '../../core/feature'
import type manifest from './favorites-filter.manifest'

/**
 * The favorites-only filter (D123): a star in the sidebar's workspace header,
 * left of the date-view bell. While it is on, the list keeps only the favorite
 * sessions (and blank sessions, which the host shows as a fresh conversation)
 * and only the workspaces that hold one; everything else is hidden in place.
 *
 * The rows stay the host's own nodes: the filter only marks them hidden, so
 * selection, menus, drag and the host's own views keep working. The choice is
 * remembered in this browser, as the archive manager remembers its own.
 */

/** Marks a row or its wrapper the filter hides (the stylesheet turns it off). */
const HIDDEN_ATTRIBUTE = 'data-dsh-claude-favorites-hidden'
/** Where the choice is kept in this browser. */
const STORAGE_KEY = 'dsh-claude-style-hb.favoritesOnly'
/** The bell's container (active-shelf): the star stands immediately left of it. */
const BELL_ACTIONS_SELECTOR = '.dsh-claude-active-shelf-actions'
/** The date view's own headings: one with no visible row beneath it is hidden too. */
const DATE_HEADER_SELECTOR = '.dsh-claude-date-header'
/** The host's 「展开其余 N 个会话」 button: hidden while the filter is on. */
const OVERFLOW_SELECTOR = '[data-dsh-claude-part~="session-overflow"]'
/** The sidebar slot: the whole column the filter works within. */
const sidebarSlot = cacheFirstMatch<HTMLElement>(SIDEBAR_SLOT_SELECTOR)

/** The star: the same 16px grid and 1px stroke as the host's own header icons. */
const STAR_SVG = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2.1l1.86 3.77 4.16.6-3.01 2.94.71 4.14L8 11.5l-3.72 2.05.71-4.14-3.01-2.94 4.16-.6z"/></svg>'

function readStored(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    // Storage may be denied; the filter still works for this page.
    return false
  }
}

function writeStored(on: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, on ? '1' : '0')
  } catch {
    // A private browser can refuse persistence without invalidating the filter.
  }
}

export function install(ctx: HostContext, ui: FeatureUi<typeof manifest>) {
  let on = readStored()
  let disposed = false

  function schedule() {
    if (!disposed) ui.schedule?.()
  }

  const seat = createHeaderSeat({
    boxClassName: 'dsh-claude-favorites-filter-actions',
    label: copy('favoritesOnly'),
    build: () => buildHeaderAction({
      className: 'dsh-claude-favorites-filter-trigger',
      iconClassName: 'dsh-claude-favorites-filter-icon',
      svg: STAR_SVG,
      label: copy('favoritesOnly'),
      pressed: on,
      onClick: () => {
        on = !on
        writeStored(on)
        schedule()
      },
    }),
  })

  /** Seat the star in the workspace header, immediately left of the date bell. */
  function seatStar() {
    const header = findSectionHeader(headerWatch)
    const anchor = header === null ? null : (header.querySelector(BELL_ACTIONS_SELECTOR) ?? header.querySelector(SECTION_ACTIONS_SELECTOR))
    seat.seat(header, anchor)
  }

  function setHidden(element: HTMLElement, hidden: boolean) {
    if (hidden) {
      if (!element.hasAttribute(HIDDEN_ATTRIBUTE)) element.setAttribute(HIDDEN_ATTRIBUTE, '')
    } else if (element.hasAttribute(HIDDEN_ATTRIBUTE)) {
      element.removeAttribute(HIDDEN_ATTRIBUTE)
    }
  }

  /** Whether the date heading has a visible session row below it before the next heading. */
  function headingHasRow(heading: HTMLElement): boolean {
    for (let node = heading.nextElementSibling; node !== null; node = node.nextElementSibling) {
      if (!(node instanceof HTMLElement)) continue
      if (node.matches(DATE_HEADER_SELECTOR)) return false
      if (node.hasAttribute(HIDDEN_ATTRIBUTE) || node.style.display === 'none') continue
      if (node.matches(SESSION_ROW_SELECTOR) || node.querySelector(SESSION_ROW_SELECTOR) !== null) return true
    }
    return false
  }

  /** Mark the list: session rows outside the favorites, empty groups, overflow buttons and empty date headings. */
  function apply(sidebar: HTMLElement) {
    const favorites = new Set(source.ids())
    const sessions = hostSnapshot(hostSessions(ctx)?.list)
    for (const row of sidebar.querySelectorAll<HTMLElement>(SESSION_ROW_SELECTOR)) {
      const key = row.getAttribute(SESSION_ROW_KEY_ATTRIBUTE) ?? ''
      if (!key.startsWith('session:')) continue
      const id = key.slice('session:'.length)
      const box = row.parentElement
      if (box === null) continue
      const keep = !on || favorites.has(id) || sessions?.byId?.[id]?.blank === true
      setHidden(box, !keep)
    }
    for (const section of sidebar.querySelectorAll<HTMLElement>('[data-dsh-claude-part~="group-section"]')) {
      const hasRow = [...section.querySelectorAll<HTMLElement>(SESSION_ROW_SELECTOR)]
        .some(row => row.parentElement !== null && !row.parentElement.hasAttribute(HIDDEN_ATTRIBUTE))
      setHidden(section, on && !hasRow)
    }
    for (const button of sidebar.querySelectorAll<HTMLElement>(OVERFLOW_SELECTOR)) setHidden(button, on)
    for (const heading of sidebar.querySelectorAll<HTMLElement>(DATE_HEADER_SELECTOR)) {
      setHidden(heading, on && !headingHasRow(heading))
    }
  }

  function pass() {
    seatStar()
    const trigger = seat.trigger()
    if (trigger !== null) setAttributeIfChanged(trigger, 'aria-pressed', String(on))
    const sidebar = sidebarSlot()
    if (sidebar !== null) apply(sidebar)
  }

  const source = createFavoritesSource(ctx)
  const stopSource = source.subscribe(schedule)
  const sessions = hostSessions(ctx)
  const stopSessions = sessions?.list.subscribe(schedule) ?? null
  /** The header rows the bus knows: a rebuilt header brings the star back with it. */
  const headerWatch = observeMatches<HTMLElement>(SECTION_HEADER_SELECTOR, schedule)
  const stopWatch = watchSidebar(schedule)

  ui.favoritesFilter = {
    sync: pass,
    skipOnContentOnly: true,
  }
  schedule()

  return () => {
    disposed = true
    stopSource()
    source.dispose()
    stopSessions?.()
    stopWatch()
    headerWatch.release()
    seat.dispose()
    delete ui.favoritesFilter
  }
}
