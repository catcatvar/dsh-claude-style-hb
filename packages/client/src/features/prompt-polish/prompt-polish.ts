import { PROMPT_POLISH_PATH } from '@dsh-claude-style/contracts/routes'
import { COMPOSER_PRIMARY_BUTTON_SELECTOR } from '@dsh-claude-style/contracts/dom'
import { liveCopy } from '../../core/i18n'
import { readHostJson } from '@dsh-claude-style/engine/resource'
import { observeMatches, observeSize, subscribeMutations } from '@dsh-claude-style/engine/bus'
import { writeBodyProperty } from '@dsh-claude-style/engine/body-properties'
import { readPrefs } from '../../core/prefs'
import { currentComposer } from '../../shared/composer-draft'
import { copy } from './copy'
import type { PromptPolishAnswer } from '@dsh-claude-style/contracts/prompt'
import type { HostContext } from '@dsh-claude-style/engine/host'
import type { FeatureUi } from '../../core/feature'
import type manifest from './prompt-polish.manifest'

/** The rewrite button's own width plus the gap after it, so the stashed-draft button beside it knows where to stand. */
const POLISH_OFFSET_VAR = '--dsh-claude-polish-offset'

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

/**
 * The button itself, standing immediately before the composer's primary button (D121).
 * The host offers no slot beside that button, so it is written into the page there and
 * put back whenever the card redraws the row around it.
 */
function createPolishElement(run: () => Promise<void>) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'dsh-claude-prompt-tool dsh-claude-prompt-tool-send'
  button.title = copy('promptPolishButton')
  button.textContent = copy('promptPolishButton')
  let busy = false
  button.addEventListener('click', () => {
    if (busy) return
    busy = true
    button.disabled = true
    void run().finally(() => {
      busy = false
      button.disabled = false
    })
  })
  return button
}

/**
 * Keep the button immediately before the composer's primary button, so the rewrite
 * stands at the send arrow's left and reads as part of that end of the row (D121).
 * The row carries a send and a stop button and shows one at a time; anchoring on the
 * first of them keeps the rewrite in the same place as the two swap.
 */
function mountPolishButton(button: HTMLButtonElement) {
  let matches: { all(): HTMLElement[], release(): void } | null = null
  function place() {
    const primary = matches === null ? undefined : matches.all()[0]
    if (primary === undefined) return
    const parent = primary.parentElement
    if (parent === null) return
    if (button.parentElement === parent && button.nextElementSibling === primary) return
    if (button.parentElement !== null && button.parentElement !== parent) button.remove()
    parent.insertBefore(button, primary)
  }
  // The button arrives and leaves with the composer, and a redraw of the row around it
  // may drop a node the host does not own, so both are read rather than assumed (D40).
  matches = observeMatches<HTMLElement>(COMPOSER_PRIMARY_BUTTON_SELECTOR, place)
  const stopRedraws = subscribeMutations(document.body, { childList: true, subtree: true, skipQuiet: true }, place)
  place()
  return () => {
    button.remove()
    stopRedraws()
    matches?.release()
    matches = null
  }
}

/**
 * Ctrl/Cmd+Shift+P and the composer's own button both run the same polish (D121).
 * The button stands at the send arrow's left, where the reader commits a draft; the
 * shortcut remains for the reader who would rather not leave the keyboard.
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
  const button = createPolishElement(polish)
  // The host's locale service answers after a plugin installs, so the button's
  // wording is read again on the next frame and on every language switch (D12).
  const stopWording = liveCopy(() => {
    const text = copy('promptPolishButton')
    if (button.title !== text) button.title = text
    if (button.textContent !== text) button.textContent = text
  }, ctx)
  const unmount = mountPolishButton(button)
  // The stashed-draft button stands to the left of this one (shared/prompt-tools.css),
  // so its right offset follows the width the rewrite button is measured at; a wording
  // change moves the width and the observer writes the new one.
  const stopMeasure = observeSize(button, () => {
    if (!button.isConnected) return
    writeBodyProperty(POLISH_OFFSET_VAR, `${button.offsetWidth + 4}px`)
  })
  ui.promptPolish = {}

  return () => {
    disposed = true
    window.removeEventListener('keydown', onKeyDown, true)
    stopMeasure()
    writeBodyProperty(POLISH_OFFSET_VAR, null)
    stopWording()
    unmount()
    delete ui.promptPolish
  }
}
