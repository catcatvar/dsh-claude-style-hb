import { SIDEBAR_SLOT_SELECTOR } from '@dsh-claude-style/contracts/dom'
import { observeMatches } from '@dsh-claude-style/engine/bus'
import { setAttributeIfChanged } from '@dsh-claude-style/engine/dom'
import { cacheFirstMatch } from '@dsh-claude-style/engine/host'
import { buildHeaderAction, createHeaderSeat, findSectionHeader, SECTION_ACTIONS_SELECTOR, SECTION_HEADER_SELECTOR } from './section-header'
import { applySidebarRowFilter } from './sidebar-row-filter'
import { watchSidebar } from './sidebar-watch'
import { createSourceFollow } from './source-follow'
import type { AnnouncingSource } from './source-follow'

/**
 * The sidebar list's one-row filters (D123, D124): a button in the workspace
 * header that keeps only the sessions it names, and hides the rest in place.
 * The favorites-only star, the unread-only envelope and the automated-tasks
 * clock are the instances; what each one keeps and how it looks are its own,
 * the rest is here once. Only one filter is ever on: switching one on releases
 * the others at once, so their hidden marks are gone before the new one marks
 * the list.
 */

/** The bell's box (active-shelf): a filter's button stands immediately left of it. */
export const BELL_ACTIONS_SELECTOR = '.dsh-claude-active-shelf-actions'
/** The sidebar slot: the whole column a filter works within. */
const sidebarSlot = cacheFirstMatch<HTMLElement>(SIDEBAR_SLOT_SELECTOR)

/** One mounted filter, as its siblings know it: whether it is on, and how to switch it off. */
interface SidebarFilterMember {
  isOn(): boolean
  turnOff(): void
}

/** Every mounted filter: the buttons are mutually exclusive, so one turning on turns the rest off. */
const members = new Set<SidebarFilterMember>()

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
  /**
   * The accessible name, also the label of the host tooltip. Read on every pass:
   * the host's locale service answers after a plugin installs, so a name read once
   * at install time would stay in the fallback language.
   */
  label(): string
  /** The selector of the box the button stands immediately left of, when it is there. */
  leftOf: string
  /** Whether a session stays visible while the filter is on. */
  keep(id: string): boolean
  /** Ask the scheduler for a pass. */
  schedule(): void
  /**
   * The host sources this filter reads right now. Read again on every pass:
   * a host service can arrive after this plugin installs and is replaced
   * rather than mutated, so a service is never captured once at install.
   */
  sources(): readonly (AnnouncingSource | null | undefined)[]
  /** The workspace groups holding a kept session while this filter is on, from the host's lists; null while unavailable. */
  groups(): ReadonlySet<string> | null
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
  /** The name the button and its tooltip were last given, so a pass writes only on a change. */
  let spokenLabel = ''

  const member: SidebarFilterMember = {
    isOn: () => on,
    turnOff() {
      if (!on) return
      on = false
      writeStored(options.storageKey, false)
      // Clear this filter's own marks now, before the new filter's pass reads the list.
      pass()
    },
  }

  const seat = createHeaderSeat({
    boxClassName: options.boxClassName,
    label: options.label(),
    build: () => buildHeaderAction({
      className: options.triggerClassName,
      iconClassName: options.iconClassName,
      svg: options.svg,
      label: options.label(),
      pressed: on,
      onClick: () => {
        on = !on
        writeStored(options.storageKey, on)
        if (on) {
          for (const other of members) {
            if (other !== member) other.turnOff()
          }
        }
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
    followed.follow(options.sources())
    seatButton()
    const trigger = seat.trigger()
    if (trigger !== null) setAttributeIfChanged(trigger, 'aria-pressed', String(on))
    // The name follows the interface language, which the host's locale service can
    // name only after this plugin has installed (D12).
    const label = options.label()
    if (label !== spokenLabel) {
      spokenLabel = label
      if (trigger !== null) setAttributeIfChanged(trigger, 'aria-label', label)
      seat.tip()?.setLabel(label)
    }
    const sidebar = sidebarSlot()
    const groups = on ? options.groups() : null
    if (sidebar !== null) applySidebarRowFilter(sidebar, options.token, on, options.keep, groups)
  }

  /** The header rows the bus knows: a rebuilt header brings the button back with it. */
  const headerWatch = observeMatches<HTMLElement>(SECTION_HEADER_SELECTOR, () => options.schedule())
  const stopWatch = watchSidebar(() => options.schedule())
  /** One subscription on each source the last pass read. */
  const followed = createSourceFollow(() => options.schedule())
  const stops = [stopWatch, () => { headerWatch.release() }]
  // A page reloaded with several filters stored as on keeps only the last installed.
  if (on) {
    for (const other of members) other.turnOff()
  }
  members.add(member)
  options.schedule()

  return {
    pass,
    dispose() {
      members.delete(member)
      for (const stop of stops) stop()
      followed.release()
      seat.dispose()
    },
  }
}
