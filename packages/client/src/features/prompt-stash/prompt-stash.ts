import * as React from 'react'
import { AUTO_POPOVER_ALL } from '../../constants'
import { buildElement } from '@dsh-claude-style/engine/dom'
import { registerSlotEntries } from '@dsh-claude-style/engine/host'
import { liveCopy } from '../../core/i18n'
import { readPrefs } from '../../core/prefs'
import { POPOVER_CLOSE_DELAY, POPOVER_OPEN_DELAY, buildPopoverItem, canOpenPopover, closeOtherPopovers, createHoverIntent, positionAnchoredPopover, registerPopover, setMenuPopoverOpen, unregisterPopover } from '../../shared/popover'
import { currentComposer } from '../../shared/composer-draft'
import { readStash, stashDraft, takeAt, takeDraft } from '../../shared/prompt-draft'
import { copy } from './copy'
import type { HostContext } from '@dsh-claude-style/engine/host'
import type { FeatureUi } from '../../core/feature'
import type manifest from './prompt-stash.manifest'

/** The host slot the button stands in: the composer's leading one, so it reads first (D121). */
const BUTTON_SLOT = 'conversation.input.left'

/** The key one session's drafts live under; the session keeps its own list (D121). */
const KEY_PREFIX = 'dsh-claude-style-hb.promptStash.'

/** The menu's own name among the skin's popovers: only one of them stands open (D121). */
const MENU_KEY = 'claude-style-prompt-stash'

/** Where the list hangs off its button: above the composer's leading tools, from its left edge. */
const MENU_PLACEMENT = { side: 'above-left', gap: 6, important: true } as const

/** The drafts stored for one session; a list this browser will not parse reads as empty. */
function read(key: string): string[] {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? [] : readStash(JSON.parse(raw))
  } catch (error) {
    // A stored list that cannot be read is a convenience the reader rebuilds by
    // stashing again, so it is dropped rather than stopping the press (D12).
    console.warn('prompt-stash: the stored drafts could not be read', error)
    return []
  }
}

function write(key: string, entries: readonly string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(entries))
  } catch (error) {
    // Storage is full or denied: the draft already left the composer, so say so
    // rather than failing the press silently (D12).
    console.warn('prompt-stash: the drafts could not be stored', error)
  }
}

/**
 * One line of a stored draft, as the list shows it: the first line that carries words,
 * flattened, because a row is a way to recognise a draft rather than to read it.
 */
function previewOf(draft: string): string {
  const lines = draft.split('\n')
  for (const line of lines) {
    const text = line.trim()
    if (text !== '') return text
  }
  return draft.trim()
}

/**
 * The list the stash button hangs (D121): the drafts the session on screen holds, newest
 * first, each one press away from the composer. It opens on the same dwell the composer's
 * other menus open on and reads the list at the moment it opens, so a draft put away or
 * taken back by the button or by the shortcut is what the next look lists.
 */
function createStashMenu(ctx: HostContext) {
  const popover = buildElement('div', 'dsh-claude-popover-card dsh-claude-stash-menu')
  setMenuPopoverOpen(popover, false)
  document.body.appendChild(popover)

  let trigger: HTMLButtonElement | null = null
  let intent: ReturnType<typeof createHoverIntent> | null = null
  let outsideListener: ((event: PointerEvent) => void) | null = null
  let resizeListener: (() => void) | null = null

  /** Whether the dwell covers this menu: the preference's `all` scope (D121). */
  function hoverOn() {
    return readPrefs().autoPopover === AUTO_POPOVER_ALL
  }

  /** The drafts the session on screen holds, with the key they live under. */
  function stored(): { key: string, drafts: string[] } | null {
    const composer = currentComposer(ctx)
    if (composer === null) return null
    const key = KEY_PREFIX + composer.sessionId
    return { key, drafts: read(key) }
  }

  function close() {
    if (popover.getAttribute('data-open') !== 'true') return
    setMenuPopoverOpen(popover, false, trigger)
  }

  /** Take one listed draft back into the composer, dropping it from the list. */
  function take(index: number) {
    const composer = currentComposer(ctx)
    const held = stored()
    if (composer === null || held === null) return
    const taken = takeAt(held.drafts, index)
    if (taken.draft === null) return
    write(held.key, taken.entries)
    composer.input.setDraft(taken.draft)
    composer.input.focus()
    close()
  }

  /** Fill the list from the session's own drafts; an empty one says so rather than opening blank. */
  function render() {
    while (popover.firstChild !== null) popover.removeChild(popover.firstChild)
    const held = stored()
    const drafts = held === null ? [] : held.drafts
    if (drafts.length === 0) {
      popover.appendChild(buildElement('p', 'dsh-claude-stash-empty', copy('promptStashEmpty')))
      return
    }
    for (let i = 0; i < drafts.length; i++) {
      const draft = drafts[i]!
      const built = buildPopoverItem({ role: 'menuitem' })
      built.text.textContent = previewOf(draft)
      // The row recognizes the draft; the whole of it is the tooltip's job.
      built.row.title = draft
      built.row.addEventListener('click', event => {
        event.stopPropagation()
        take(i)
      })
      popover.appendChild(built.row)
    }
  }

  function open() {
    if (trigger === null || trigger.disabled || !canOpenPopover(trigger)) return
    if (intent !== null) intent.cancel()
    render()
    closeOtherPopovers(MENU_KEY)
    positionAnchoredPopover(trigger, popover, MENU_PLACEMENT)
    setMenuPopoverOpen(popover, true, trigger)
  }

  registerPopover(MENU_KEY, close)

  /** Wire one mounted button to the list; the latest mount is the one the list hangs from. */
  function bind(button: HTMLButtonElement) {
    trigger = button
    button.setAttribute('aria-haspopup', 'menu')
    button.setAttribute('aria-expanded', 'false')
    intent = createHoverIntent(open, close, POPOVER_OPEN_DELAY, POPOVER_CLOSE_DELAY)
    const live = () => intent!

    function onEnter() {
      if (hoverOn()) live().scheduleOpen()
    }
    function onLeave() {
      if (hoverOn()) live().scheduleClose()
    }
    function onMenuEnter() {
      live().cancel()
    }
    function onMenuLeave() {
      live().scheduleClose()
    }
    // The button's own press puts a draft away or takes the newest back; the list then
    // reports what that press left, and a press with the list shut opens it.
    function onPress() {
      if (popover.getAttribute('data-open') === 'true') window.setTimeout(render, 0)
      else open()
    }

    button.addEventListener('mouseenter', onEnter)
    button.addEventListener('mouseleave', onLeave)
    button.addEventListener('click', onPress)
    popover.addEventListener('mouseenter', onMenuEnter)
    popover.addEventListener('mouseleave', onMenuLeave)

    if (outsideListener === null) {
      outsideListener = event => {
        if (popover.getAttribute('data-open') !== 'true' || trigger === null) return
        const target = event.target as Node
        if (trigger.contains(target) || popover.contains(target)) return
        close()
      }
      document.addEventListener('pointerdown', outsideListener)
    }
    if (resizeListener === null) {
      resizeListener = close
      window.addEventListener('resize', resizeListener)
    }

    return () => {
      button.removeEventListener('mouseenter', onEnter)
      button.removeEventListener('mouseleave', onLeave)
      button.removeEventListener('click', onPress)
      popover.removeEventListener('mouseenter', onMenuEnter)
      popover.removeEventListener('mouseleave', onMenuLeave)
      if (trigger === button) {
        close()
        trigger = null
      }
      intent = null
    }
  }

  return {
    bind,
    /** Take the list, its listeners and its registry entry down. */
    dispose() {
      unregisterPopover(MENU_KEY)
      if (intent !== null) intent.cancel()
      if (outsideListener !== null) {
        document.removeEventListener('pointerdown', outsideListener)
        outsideListener = null
      }
      if (resizeListener !== null) {
        window.removeEventListener('resize', resizeListener)
        resizeListener = null
      }
      popover.parentElement?.removeChild(popover)
      trigger = null
    },
  }
}

/**
 * One press of the stash (D121): put the draft away, or take the newest one back when
 * the composer is empty. The list belongs to the session on screen, so a draft stashed
 * in one conversation is not offered in another.
 */
function createStasher(ctx: HostContext) {
  function toggle() {
    const composer = currentComposer(ctx)
    if (composer === null) return
    const key = KEY_PREFIX + composer.sessionId
    const entries = read(key)
    const draft = composer.input.state.getSnapshot().draft
    if (draft.trim() !== '') {
      write(key, stashDraft(entries, draft))
      composer.input.setDraft('')
      composer.input.focus()
      return
    }
    const taken = takeDraft(entries)
    if (taken.draft === null) return
    write(key, taken.entries)
    composer.input.setDraft(taken.draft)
    composer.input.focus()
  }

  return { toggle }
}

/** The toolbar button: the same two-way press the shortcut makes, with the list beside it. */
function createStashButton(toggle: () => void, menu: ReturnType<typeof createStashMenu>) {
  return function StashButton() {
    const ref = React.useRef<HTMLButtonElement | null>(null)
    // The host's locale service answers after a plugin installs, so the wording is
    // read again on the next frame and on every language switch (D12).
    const [, bump] = React.useState(0)
    React.useEffect(() => liveCopy(() => bump(value => value + 1)), [])
    React.useEffect(() => {
      const button = ref.current
      if (button === null) return
      return menu.bind(button)
    }, [])
    return React.createElement('button', {
      ref,
      type: 'button',
      className: 'dsh-claude-prompt-tool dsh-claude-prompt-tool-left',
      title: copy('promptStashButton'),
      onClick: toggle,
    }, copy('promptStashButton'))
  }
}

/**
 * Ctrl/Cmd+S and the composer's own button both run the stash (D121). The button sits
 * in the host's right-hand input slot so the reader finds it beside the other composer
 * controls; the shortcut remains for the reader working at the keyboard.
 */
export function install(ctx: HostContext, ui: FeatureUi<typeof manifest>) {
  let disposed = false
  const stasher = createStasher(ctx)
  const menu = createStashMenu(ctx)

  function onKeyDown(event: KeyboardEvent) {
    if (disposed) return
    const pressed = (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 's'
    if (!pressed) return
    if (currentComposer(ctx) === null) return
    event.preventDefault()
    stasher.toggle()
  }

  window.addEventListener('keydown', onKeyDown, true)
  const fiber = registerSlotEntries(ctx, [{
    options: { name: BUTTON_SLOT, id: 'claude-style-prompt-stash', order: 31 },
    component: createStashButton(stasher.toggle, menu),
  }], 'dsh-claude-style-hb: prompt stash button')
  ui.promptStash = {}

  return () => {
    disposed = true
    window.removeEventListener('keydown', onKeyDown, true)
    fiber?.dispose()
    menu.dispose()
    delete ui.promptStash
  }
}
