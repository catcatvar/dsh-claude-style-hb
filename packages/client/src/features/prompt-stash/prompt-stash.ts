import { currentComposer } from '../../shared/composer-draft'
import { readStash, stashDraft, takeDraft } from '../../shared/prompt-draft'
import type { HostContext } from '@dsh-claude-style/engine/host'
import type { FeatureUi } from '../../core/feature'
import type manifest from './prompt-stash.manifest'

/** The key one session's drafts live under; the session keeps its own list (D121). */
const KEY_PREFIX = 'dsh-claude-style-hb.promptStash.'

/** The drafts stored for one session; a list this browser will not parse reads as empty. */
function read(key: string): string[] {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? [] : readStash(JSON.parse(raw))
  } catch (error) {
    // The stash is a convenience the reader rebuilds by stashing again, so a stored
    // list that cannot be read is dropped rather than stopping the shortcut (D12).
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
 * Ctrl/Cmd+S puts the draft away and Ctrl/Cmd+S on an empty composer brings the
 * newest one back (D121). The list belongs to the session on screen: a draft stashed
 * in one conversation is not offered in another.
 */
export function install(ctx: HostContext, ui: FeatureUi<typeof manifest>) {
  let disposed = false

  function onKeyDown(event: KeyboardEvent) {
    if (disposed) return
    const save = (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 's'
    if (!save) return
    const composer = currentComposer(ctx)
    if (composer === null) return
    event.preventDefault()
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

  window.addEventListener('keydown', onKeyDown, true)
  ui.promptStash = {}

  return () => {
    disposed = true
    window.removeEventListener('keydown', onKeyDown, true)
    delete ui.promptStash
  }
}
