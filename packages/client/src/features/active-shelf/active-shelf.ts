import { DATE_VIEW_TOGGLE_EVENT } from '../../constants'
import { observeMatches } from '@dsh-claude-style/engine/bus'
import { copy } from './copy'
import { buildHeaderAction, createHeaderSeat, findSectionHeader, SECTION_ACTIONS_SELECTOR, SECTION_HEADER_SELECTOR } from '../../shared/section-header'
import { watchSidebar } from '../../shared/sidebar-watch'
import { requestFrame } from '@dsh-claude-style/engine/frame'

/**
 * The sidebar's workspace section header: the bell that switches the date view.
 *
 * 铃铛只做一件事：按下去把整个列表在「工作区 + 会话」和「按日期」之间换一次。
 * 日期视图开着时它带一层品牌色背光，读者一眼看出现在是哪种排法。
 *
 * 位置在宿主的「工作区」标题行右端，插在它自己的两枚分区动作之前：那一行本来就是
 * 分区的动作区，铃铛和它们同排读成一组。标题行只在侧栏宽的时候画出来，窄栏里铃铛
 * 就不挂。按钮形状、落座与宿主提示由 shared/section-header.ts 统一提供（D123）。
 *
 * 搜索不从这一行给入口：「独立」风格下皮肤自己的搜索按钮已经在上方，`icon` 风格下
 * 宿主自己的搜索按钮就站在这一行，两种都已有入口，再加一枚只会重复。
 */

/** 日期视图开着：铃铛读它画按下态（无障碍也读它）。 */
const DATE_VIEW_ATTRIBUTE = 'data-dsh-claude-date-groups'

/** 铃铛：同一套 16px 网格与 1px 描边，墨迹范围与旁边宿主的图标相当。 */
const BELL_SVG = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2.9a3.6 3.6 0 0 0-3.6 3.6v2.2c0 1.4-.5 2.5-1.4 3.4h10c-.9-.9-1.4-2-1.4-3.4V6.5A3.6 3.6 0 0 0 8 2.9Z"/><path d="M6.6 12.3a1.4 1.4 0 0 0 2.8 0"/></svg>'

export function install() {
  let cancelFrame: (() => void) | null = null

  const seat = createHeaderSeat({
    boxClassName: 'dsh-claude-active-shelf-actions',
    label: copy('viewByDate'),
    build: () => buildHeaderAction({
      className: 'dsh-claude-active-shelf-trigger',
      iconClassName: 'dsh-claude-active-shelf-trigger-icon',
      svg: BELL_SVG,
      label: copy('viewByDate'),
      // 日期视图默认关着：按它排成日期段落，再按一次换回宿主的「工作区 + 会话」。
      onClick: () => { document.dispatchEvent(new CustomEvent(DATE_VIEW_TOGGLE_EVENT)) },
    }),
  })

  /** 挂进「工作区」标题行的右端，插在宿主自己的两枚分区动作之前；没有这一行时摘走。 */
  function seatActions() {
    const header = findSectionHeader(headerWatch)
    seat.seat(header, header === null ? null : header.querySelector<HTMLElement>(SECTION_ACTIONS_SELECTOR))
  }

  /** 一遍：挂好铃铛，再让它说实话（按下态与名字）。 */
  function pass() {
    seatActions()
    const trigger = seat.trigger()
    if (trigger === null) return
    const pressed = document.body.hasAttribute(DATE_VIEW_ATTRIBUTE)
    const label = pressed ? copy('viewByWorkspace') : copy('viewByDate')
    if (trigger.getAttribute('aria-pressed') !== String(pressed)) trigger.setAttribute('aria-pressed', String(pressed))
    if (trigger.getAttribute('aria-label') !== label) trigger.setAttribute('aria-label', label)
    seat.tip()?.setLabel(label)
  }

  /** 等这一帧写：宿主的重建会连着来几次，攒到一帧里只做一遍。 */
  function schedule() {
    if (cancelFrame !== null) return
    cancelFrame = requestFrame({
      write() {
        cancelFrame = null
        pass()
      },
    })
  }

  /** 宿主的顶行会重建、列表的行会在列表之间搬：都只算侧栏里的变化，挂好再走一遍。 */
  const stopWatch = watchSidebar(schedule)
  /** 侧栏里的分区标题行，由总线按选择器维护（D40）：标题行重建时铃铛跟着重挂。 */
  const headerWatch = observeMatches<HTMLElement>(SECTION_HEADER_SELECTOR, schedule)

  pass()

  return () => {
    stopWatch()
    headerWatch.release()
    if (cancelFrame !== null) cancelFrame()
    seat.dispose()
  }
}
