import * as React from 'react'
import { registerSlotEntries } from '@dsh-claude-style/engine/host'
import { currentComposer } from '../../shared/composer-draft'
import { readStash, stashDraft, takeDraft } from '../../shared/prompt-draft'
import { copy } from './copy'
import type { HostContext } from '@dsh-claude-style/engine/host'
import type { FeatureUi } from '../../core/feature'
import type manifest from './prompt-stash.manifest'

/** The host slot the button stands in: the composer's leading one, so it reads first (D121). */
const BUTTON_SLOT = 'conversation.input.left'

/** The key one session's drafts live under; the session keeps its own list (D121). */
const KEY_PREFIX = 'dsh-claude-style-hb.promptStash.'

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

/** The toolbar button: the same two-way press the shortcut makes. */
function createStashButton(toggle: () => void) {
  return function StashButton() {
    return React.createElement('button', {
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
    component: createStashButton(stasher.toggle),
  }], 'dsh-claude-style-hb: prompt stash button')
  ui.promptStash = {}

  return () => {
    disposed = true
    window.removeEventListener('keydown', onKeyDown, true)
    fiber?.dispose()
    delete ui.promptStash
  }
}
