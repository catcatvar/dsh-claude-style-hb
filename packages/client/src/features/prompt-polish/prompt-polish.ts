import { PROMPT_POLISH_PATH } from '@dsh-claude-style/contracts/routes'
import { readHostJson } from '@dsh-claude-style/engine/resource'
import { readPrefs } from '../../core/prefs'
import { currentComposer } from '../../shared/composer-draft'
import type { CurrentComposer } from '../../shared/composer-draft'
import type { PromptPolishAnswer } from '@dsh-claude-style/contracts/prompt'
import type { HostContext } from '@dsh-claude-style/engine/host'
import type { FeatureUi } from '../../core/feature'
import type manifest from './prompt-polish.manifest'

/** The draft a rewrite replaced, and the text it became, so one pair can be undone. */
interface Rewrite {
  sessionId: string
  draft: string
  polished: string
}

/**
 * Ctrl/Cmd+Shift+P rewrites the draft through the host's own model, and the same keys
 * on the rewrite it just made hand the reader's own text back (D121).
 *
 * The draft never leaves the machine it was typed on further than its own host: the
 * model and its credential live on the host half, and the page carries text in and
 * text out. A refused rewrite leaves the draft exactly as the reader wrote it and
 * reports once, because the composer is not the place for a modal (D12).
 */
export function install(ctx: HostContext, ui: FeatureUi<typeof manifest>) {
  let disposed = false
  /** Whether a rewrite is in flight; a second press while one runs is ignored. */
  let busy = false
  let last: Rewrite | null = null

  async function run(composer: CurrentComposer) {
    const draft = composer.input.state.getSnapshot().draft
    if (draft.trim() === '') return
    // The same keys on the text the last rewrite produced give the reader's own back.
    if (last !== null && last.sessionId === composer.sessionId && last.polished === draft) {
      composer.input.setDraft(last.draft)
      composer.input.focus()
      last = null
      return
    }
    busy = true
    try {
      const answer = await readHostJson(PROMPT_POLISH_PATH, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ draft, style: readPrefs().promptPolishStyle }),
      }) as (PromptPolishAnswer & { ok?: unknown }) | null
      const polished = typeof answer?.polished === 'string' ? answer.polished : ''
      if (polished === '') throw new Error('the host answered no rewrite')
      last = { sessionId: composer.sessionId, draft, polished }
      composer.input.setDraft(polished)
      composer.input.focus()
    } catch (error) {
      console.warn('prompt-polish: the draft was not rewritten', error)
    } finally {
      busy = false
    }
  }

  function onKeyDown(event: KeyboardEvent) {
    if (disposed || busy) return
    const polish = (event.ctrlKey || event.metaKey) && event.shiftKey && !event.altKey && event.key.toLowerCase() === 'p'
    if (!polish) return
    const composer = currentComposer(ctx)
    if (composer === null) return
    event.preventDefault()
    void run(composer)
  }

  window.addEventListener('keydown', onKeyDown, true)
  ui.promptPolish = {}

  return () => {
    disposed = true
    window.removeEventListener('keydown', onKeyDown, true)
    delete ui.promptPolish
  }
}
