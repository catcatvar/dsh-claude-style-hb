import * as React from 'react'
import { PROMPT_POLISH_PATH } from '@dsh-claude-style/contracts/routes'
import { readHostJson } from '@dsh-claude-style/engine/resource'
import { registerSlotEntries } from '@dsh-claude-style/engine/host'
import { readPrefs } from '../../core/prefs'
import { currentComposer } from '../../shared/composer-draft'
import { copy } from './copy'
import type { PromptPolishAnswer } from '@dsh-claude-style/contracts/prompt'
import type { HostContext } from '@dsh-claude-style/engine/host'
import type { FeatureUi } from '../../core/feature'
import type manifest from './prompt-polish.manifest'

/**
 * The host slot the button stands in (D121): the activity seat the host's own voice
 * input takes, entered ahead of it so the reader reaches the rewrite first.
 */
const BUTTON_SLOT = 'conversation.input.activity'

/** Ahead of the host's own entry in that seat, which registers with the default order. */
const BUTTON_ORDER = -10

/** The draft a rewrite replaced, and the text it became, so one pair can be undone. */
interface Rewrite {
  sessionId: string
  draft: string
  polished: string
}

/**
 * One polish (D121): rewrite the draft through the host's own model, or hand the
 * reader's own text back when the draft is the rewrite just made.
 *
 * The model and its credential stay on the host half; the page carries text in and
 * text out. A refused rewrite leaves the draft exactly as the reader wrote it and
 * reports once, because the composer is not the place for a modal (D12).
 */
function createPolisher(ctx: HostContext) {
  let last: Rewrite | null = null

  async function run() {
    const composer = currentComposer(ctx)
    if (composer === null) return
    const draft = composer.input.state.getSnapshot().draft
    if (draft.trim() === '') return
    // The same press on the text the last rewrite produced gives the reader's own back.
    if (last !== null && last.sessionId === composer.sessionId && last.polished === draft) {
      composer.input.setDraft(last.draft)
      composer.input.focus()
      last = null
      return
    }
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
    }
  }

  return { run }
}

/** The toolbar button: one press rewrites, the next press hands the reader's text back. */
function createPolishButton(run: () => Promise<void>) {
  return function PolishButton() {
    const [busy, setBusy] = React.useState(false)
    return React.createElement('button', {
      type: 'button',
      className: 'dsh-claude-prompt-tool',
      disabled: busy,
      title: copy('promptPolishButton'),
      onClick: () => {
        setBusy(true)
        void run().finally(() => { setBusy(false) })
      },
    }, copy('promptPolishButton'))
  }
}

/**
 * Ctrl/Cmd+Shift+P and the composer's own button both run the same polish (D121).
 * The button sits in the host's right-hand input slot, so the reader finds it where
 * the other composer controls are; the shortcut remains for the reader who would
 * rather not leave the keyboard.
 */
export function install(ctx: HostContext, ui: FeatureUi<typeof manifest>) {
  let disposed = false
  /** Whether a rewrite is in flight; a second press while one runs is ignored. */
  let busy = false
  const polisher = createPolisher(ctx)

  async function polish() {
    if (disposed || busy) return
    busy = true
    try {
      await polisher.run()
    } finally {
      busy = false
    }
  }

  function onKeyDown(event: KeyboardEvent) {
    if (disposed || busy) return
    const pressed = (event.ctrlKey || event.metaKey) && event.shiftKey && !event.altKey && event.key.toLowerCase() === 'p'
    if (!pressed) return
    if (currentComposer(ctx) === null) return
    event.preventDefault()
    void polish()
  }

  window.addEventListener('keydown', onKeyDown, true)
  const fiber = registerSlotEntries(ctx, [{
    options: { name: BUTTON_SLOT, id: 'claude-style-prompt-polish', order: BUTTON_ORDER },
    component: createPolishButton(polish),
  }], 'dsh-claude-style-hb: prompt polish button')
  ui.promptPolish = {}

  return () => {
    disposed = true
    window.removeEventListener('keydown', onKeyDown, true)
    fiber?.dispose()
    delete ui.promptPolish
  }
}
