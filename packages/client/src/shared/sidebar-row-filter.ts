import { SESSION_ROW_KEY_ATTRIBUTE, SESSION_ROW_SELECTOR } from '@dsh-claude-style/contracts/dom'

/**
 * The sidebar list's row filters (D123, D124): the favorites-only star and the
 * unread-only bell share one way of hiding rows — mark the host's own nodes,
 * let the stylesheet turn them off, and keep empty groups, the overflow button
 * and empty date headings hidden with them.
 *
 * A row can be hidden by more than one filter at once, so the mark carries the
 * filters that hide it as tokens: each filter adds and removes only its own,
 * and the mark leaves the element when none is left.
 */

/** The attribute a hidden row, wrapper, group section, overflow button or date heading carries. */
export const FILTER_HIDDEN_ATTRIBUTE = 'data-dsh-claude-filter-hidden'
/** The date view's own headings: one with no visible row beneath it is hidden too. */
const DATE_HEADER_SELECTOR = '.dsh-claude-date-header'
/** The host's 「展开其余 N 个会话」 button: hidden while a filter is on. */
const OVERFLOW_SELECTOR = '[data-dsh-claude-part~="session-overflow"]'
/** The host's workspace group section. */
const GROUP_SECTION_SELECTOR = '[data-dsh-claude-part~="group-section"]'

/** The filter tokens an element carries; an element without the mark carries none. */
function tokensOf(element: HTMLElement): string[] {
  const value = element.getAttribute(FILTER_HIDDEN_ATTRIBUTE)
  return value === null || value === '' ? [] : value.split(' ')
}

/** Add or remove one filter's token on an element; writes only when the mark changes. */
export function setFilterHidden(element: HTMLElement, token: string, hidden: boolean): void {
  const current = tokensOf(element)
  const has = current.includes(token)
  if (hidden === has) return
  const next = hidden ? [...current, token] : current.filter(entry => entry !== token)
  if (next.length === 0) element.removeAttribute(FILTER_HIDDEN_ATTRIBUTE)
  else element.setAttribute(FILTER_HIDDEN_ATTRIBUTE, next.join(' '))
}

/** Whether a date heading has a visible session row below it before the next heading. */
function headingHasRow(heading: HTMLElement): boolean {
  for (let node = heading.nextElementSibling; node !== null; node = node.nextElementSibling) {
    if (!(node instanceof HTMLElement)) continue
    if (node.matches(DATE_HEADER_SELECTOR)) return false
    if (node.hasAttribute(FILTER_HIDDEN_ATTRIBUTE) || node.style.display === 'none') continue
    if (node.matches(SESSION_ROW_SELECTOR) || node.querySelector(SESSION_ROW_SELECTOR) !== null) return true
  }
  return false
}

/**
 * Mark the list for one filter. `keep` says whether a session stays visible
 * while the filter is on; with the filter off every row it marked is released.
 * Empty group sections, the host's overflow button and date headings with no
 * visible row beneath them follow the filter.
 */
export function applySidebarRowFilter(
  sidebar: HTMLElement,
  token: string,
  active: boolean,
  keep: (id: string) => boolean,
): void {
  for (const row of sidebar.querySelectorAll<HTMLElement>(SESSION_ROW_SELECTOR)) {
    const key = row.getAttribute(SESSION_ROW_KEY_ATTRIBUTE) ?? ''
    if (!key.startsWith('session:')) continue
    const box = row.parentElement
    if (box === null) continue
    setFilterHidden(box, token, active && !keep(key.slice('session:'.length)))
  }
  for (const section of sidebar.querySelectorAll<HTMLElement>(GROUP_SECTION_SELECTOR)) {
    const hasRow = [...section.querySelectorAll<HTMLElement>(SESSION_ROW_SELECTOR)]
      .some(row => row.parentElement !== null && !row.parentElement.hasAttribute(FILTER_HIDDEN_ATTRIBUTE))
    setFilterHidden(section, token, active && !hasRow)
  }
  for (const button of sidebar.querySelectorAll<HTMLElement>(OVERFLOW_SELECTOR)) setFilterHidden(button, token, active)
  for (const heading of sidebar.querySelectorAll<HTMLElement>(DATE_HEADER_SELECTOR)) {
    setFilterHidden(heading, token, active && !headingHasRow(heading))
  }
}
