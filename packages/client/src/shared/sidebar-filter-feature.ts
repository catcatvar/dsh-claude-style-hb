import { SIDEBAR_SLOT_SELECTOR } from '@dsh-claude-style/contracts/dom'
import { observeMatches } from '@dsh-claude-style/engine/bus'
import { setAttributeIfChanged } from '@dsh-claude-style/engine/dom'
import { cacheFirstMatch } from '@dsh-claude-style/engine/host'
import { buildHeaderAction, createHeaderSeat, findSectionHeader, SECTION_ACTIONS_SELECTOR, SECTION_HEADER_SELECTOR } from './section-header'
import { applySidebarRowFilter } from './sidebar-row-filter'
import { watchSidebar } from './sidebar-watch'

/**
 * The sidebar list's one-row filters (D123, D124): a button in the workspace
 * header that keeps only the sessions it names, and hides the rest in place.
 * The favorites-only star and the unread-only envelope are the two instances;
 * what each one keeps and how it looks are its own, the rest is here once.
 */

/** The bell's box (active-shelf): a filter's button stands immediately left of it. */
export const BELL_ACTIONS_SELECTOR = '.dsh-claude-active-shelf-actions'
/** The sidebar slot: the whole column a filter works within. */
const sidebarSlot = cacheFirstMatch<HTMLElement>(SIDEBAR_SLOT_SELECTOR)

export interface SidebarFilterOptions {
  /** The filter's own token in the shared hidden mark. */
  token: string
  /** Where the choice is kept in this browser. */
  storageKey: string
  /** The box's own class (beside the shared header-actions class). */
  boxClassName: string
  /** The button's own class. */
  triggerClassName: string
  /** The icon's own class. */
  iconClassName: string
  /** The glyph, as an SVG string. */
  svg: string
  /** The accessible name, also the label of the host tooltip. */
  label: string
  /** The selector of the box the button stands immediately left of, when it is there. */
  leftOf: string
  /** Whether a session stays visible while the filter is on. */
  keep(id: string): boolean
  /** Ask the scheduler for a pass. */
  schedule(): void
  /** Sources to follow: each answers the function that stops hearing it. */
  follow(): (() => void)[]
}

export interface SidebarFilter {
  /** One pass: seat the button and mark the list. */
  pass(): void
  dispose(): void
}

function readStored(key: string): boolean {
  try {
    return localStorage.getItem(key) === '1'
  } catch {
    // Storage may be denied; the filter still works for this page.
    return false
  }
}

function writeStored(key: string, on: boolean) {
  try {
    localStorage.setItem(key, on ? '1' : '0')
  } catch {
    // A private browser can refuse persistence without invalidating the filter.
  }
}

export function installSidebarFilter(options: SidebarFilterOptions): SidebarFilter {
  let on = readStored(options.storageKey)

  const seat = createHeaderSeat({
    boxClassName: options.boxClassName,
    label: options.label,
    build: () => buildHeaderAction({
      className: options.triggerClassName,
      iconClassName: options.iconClassName,
      svg: options.svg,
      label: options.label,
      pressed: on,
      onClick: () => {
        on = !on
        writeStored(options.storageKey, on)
        options.schedule()
      },
    }),
  })

  /** Seat the button in the workspace header, immediately left of the box `leftOf` names. */
  function seatButton() {
    const header = findSectionHeader(headerWatch)
    const anchor = header === null
      ? null
      : (header.querySelector(options.leftOf) ?? header.querySelector(SECTION_ACTIONS_SELECTOR))
    seat.seat(header, anchor)
  }

  function pass() {
    seatButton()
    const trigger = seat.trigger()
    if (trigger !== null) setAttributeIfChanged(trigger, 'aria-pressed', String(on))
    const sidebar = sidebarSlot()
    if (sidebar !== null) applySidebarRowFilter(sidebar, options.token, on, options.keep)
  }

  /** The header rows the bus knows: a rebuilt header brings the button back with it. */
  const headerWatch = observeMatches<HTMLElement>(SECTION_HEADER_SELECTOR, () => options.schedule())
  const stopWatch = watchSidebar(() => options.schedule())
  const stops = [...options.follow(), stopWatch, () => { headerWatch.release() }]
  options.schedule()

  return {
    pass,
    dispose() {
      for (const stop of stops) stop()
      seat.dispose()
    },
  }
}
