import { buildElement } from '@dsh-claude-style/engine/dom'
import { hostTooltip } from './host-tooltip'
import { QUIET_ATTR } from '../constants'
import type { MatchList } from '@dsh-claude-style/engine/bus'
import type { HostTooltip } from './host-tooltip'

/**
 * The sidebar's workspace section header and the seat the skin's own controls
 * take in it (D122, D123). Two features put a control there — the bell that
 * switches the date view and the star that filters the list to favorites — so
 * the way the header is recognised and a control is seated lives here once.
 */

/** 分区的标题行（parts-table 的 section-header）。 */
export const SECTION_HEADER_SELECTOR = '[data-dsh-claude-part~="section-header"]'
/** The list area the header sits beside: the header is the sibling of the list. */
const LIST_AREA_SELECTOR = '[data-dsh-claude-part~="list-area"]'
/** 标题行里的「工作区」小字：宿主在窄栏里不画它，那一行也就没有座位。 */
const SECTION_LABEL_SELECTOR = '[data-dsh-claude-part~="section-label"]'
/** 宿主自己的分区动作（筛选与新建工作区）：皮肤自己的按钮插在它们前面。 */
export const SECTION_ACTIONS_SELECTOR = '[data-dsh-claude-part~="section-actions"]'

/**
 * The header row of the session list, found among the headers the bus knows.
 * The header and the list area are siblings under one box, so that relation
 * names it; a narrow sidebar draws no label, so this answers null there.
 */
export function findSectionHeader(headers: MatchList<HTMLElement>): HTMLElement | null {
  for (const header of headers.all()) {
    const parent = header.parentElement
    if (parent === null || parent.querySelector(LIST_AREA_SELECTOR) === null) continue
    if (header.querySelector(SECTION_LABEL_SELECTOR) === null) continue
    return header
  }
  return null
}

/**
 * Seat one control in the header, immediately before `anchor` (the host's own
 * actions, or another skin control), or as the header's last child when there
 * is no anchor. Writes only when the seat has moved.
 */
export function seatInHeader(header: HTMLElement, node: HTMLElement, anchor: Element | null): void {
  const stands = node.parentElement === header &&
    (anchor !== null ? node.nextElementSibling === anchor : node === header.lastElementChild)
  if (stands) return
  if (anchor !== null) header.insertBefore(node, anchor)
  else header.appendChild(node)
}

/**
 * Build one of the skin's own controls in the workspace header (D122, D123): a
 * quiet button in the shared 28px shape whose glyph is the given SVG, and whose
 * press stays at the button — the header is the host's own row, so the press
 * must not reach the host's handlers. `pressed` is set for a toggle control.
 */
export function buildHeaderAction(options: {
  /** The feature's own class, added beside the shared action class. */
  className: string
  /** The feature's own icon class, added beside the shared icon class. */
  iconClassName: string
  /** The glyph, as an SVG string. */
  svg: string
  /** The accessible name, also the label of the host tooltip the caller hangs. */
  label: string
  /** The pressed state of a toggle control; left out for a plain action. */
  pressed?: boolean
  onClick: () => void
}): HTMLButtonElement {
  const button = buildElement('button', `dsh-claude-header-action ${options.className}`)
  button.type = 'button'
  button.setAttribute('aria-label', options.label)
  if (options.pressed !== undefined) button.setAttribute('aria-pressed', String(options.pressed))
  button.setAttribute(QUIET_ATTR, '')
  const icon = buildElement('span', `dsh-claude-header-action-icon ${options.iconClassName}`)
  icon.innerHTML = options.svg
  button.appendChild(icon)
  button.addEventListener('click', (event) => {
    event.preventDefault()
    event.stopPropagation()
    options.onClick()
  })
  return button
}

/**
 * The seat one header control takes (D122, D123): a quiet box holding the
 * button and the host's own tooltip, built on first use and seated again on
 * every pass. The caller keeps the box it hands over; `pass` answers the box
 * (null when the header is absent) and the control's tooltip.
 */
export interface HeaderSeat {
  /** The box, once built; null until the first pass that finds a header. */
  box(): HTMLElement | null
  /** The button inside the box; null until built. */
  trigger(): HTMLButtonElement | null
  /** The host tooltip around the button; null until built. */
  tip(): HostTooltip | null
  /**
   * Seat the control in the header, immediately before `anchor` (the host's
   * own actions, or another skin control). A header the pass does not find
   * takes the box off the page until the next pass puts it back.
   */
  seat(header: HTMLElement | null, anchor: Element | null): void
  dispose(): void
}

export function createHeaderSeat(options: {
  /** The box's own class, read by the feature's stylesheet. */
  boxClassName: string
  /** The accessible name, also the label of the host tooltip. */
  label: string
  /** Builds the button once the box is first seated. */
  build: () => HTMLButtonElement
}): HeaderSeat {
  let box: HTMLElement | null = null
  let trigger: HTMLButtonElement | null = null
  let tip: HostTooltip | null = null
  return {
    box: () => box,
    trigger: () => trigger,
    tip: () => tip,
    seat(header, anchor) {
      if (header === null) {
        if (box !== null && box.parentElement !== null) box.parentElement.removeChild(box)
        return
      }
      if (box === null) {
        box = buildElement('div', `dsh-claude-header-actions ${options.boxClassName}`)
        box.setAttribute(QUIET_ATTR, '')
        trigger = options.build()
        // The button is the skin's own; the tooltip is the host's, whose anchor
        // wrapper is display: contents so it takes no room in the row.
        tip = hostTooltip(trigger, options.label, { side: 'bottom' })
        box.appendChild(tip.node)
      }
      seatInHeader(header, box, anchor)
    },
    dispose() {
      tip?.release()
      tip = null
      if (box !== null && box.parentElement !== null) box.parentElement.removeChild(box)
      box = null
      trigger = null
    },
  }
}
