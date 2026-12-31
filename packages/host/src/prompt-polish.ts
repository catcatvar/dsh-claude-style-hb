/**
 * Prompt polish (D121): the host rewrites one draft through the model the reader has
 * already selected, and the browser half puts the answer back in the composer.
 *
 * The model belongs to the host: only the host side can reach `llm` and the default
 * model selection, and a page-side call would have to carry a credential. The draft
 * crosses once each way, so a polish never touches the conversation itself.
 */
import { PROMPT_POLISH_ENGINEERING, PROMPT_POLISH_MAX, PROMPT_POLISH_NATURAL, PROMPT_POLISH_STRUCTURED, PROMPT_POLISH_TIMEOUT_MS } from '@dsh-claude-style/contracts/prompt'
import { randomUUID } from 'node:crypto'
import type { PromptPolishAnswer, PromptPolishStyle } from '@dsh-claude-style/contracts/prompt'
import type { DshScope } from '@dsh-claude-style/engine/node/dsh'

/** The most tokens one rewrite may spend; a rewritten draft is never longer than its source. */
const MAX_TOKENS = 4096

/** The reasoning efforts tried in order, so a rewrite spends as little thinking as the model offers. */
const LIGHTEST_EFFORTS = ['none', 'minimal', 'low']

/**
 * The instruction each style hands the model. Every style keeps the reader's own
 * language and identifiers and invents nothing: a rewrite that adds a requirement
 * the reader did not write is worse than the draft it replaced.
 */
const INSTRUCTIONS: Readonly<Record<PromptPolishStyle, string>> = {
  [PROMPT_POLISH_NATURAL]: [
    'You rewrite a rough user draft into one clear, natural, ready-to-send prompt.',
    'Rules:',
    '1. Keep the reader\'s original meaning and tone while removing ambiguity and filler.',
    '2. Answer in the language the draft is written in.',
    '3. Never invent requirements or details; mark a gap the draft leaves as [TBD: ...].',
    '4. Output only the rewritten prompt, with no preamble and no surrounding code fence.',
  ].join('\n'),
  [PROMPT_POLISH_STRUCTURED]: [
    'You rewrite a user draft into a clear, directly sendable structured prompt.',
    'Rules:',
    '1. Keep the reader\'s exact language, intent, technical names, paths and facts.',
    '2. Organise into short Markdown headings only where the draft carries enough for them, and omit a heading with nothing under it.',
    '3. Never invent requirements, tools or constraints; mark a gap the draft leaves as [TBD: ...].',
    '4. Output only the rewritten prompt, with no preamble and no surrounding code fence.',
  ].join('\n'),
  [PROMPT_POLISH_ENGINEERING]: [
    'You refine a rough software engineering request into an actionable, unambiguous developer prompt.',
    'Rules:',
    '1. Preserve every file path, identifier, command, error message and version verbatim.',
    '2. Clarify scope, the target behaviour, the constraints the draft names, and how the work is proved done.',
    '3. Answer in the draft\'s language; never fabricate files, APIs or requirements; mark a gap as [TBD: ...].',
    '4. Output only the refined prompt, with no preamble and no surrounding code fence.',
  ].join('\n'),
}

/** The service the routes own for the life of their scope. */
export interface PromptPolishService {
  /** Whether the host carries a model this plugin can call at all. */
  readonly available: boolean
  polish(draft: string, style: PromptPolishStyle): Promise<PromptPolishAnswer>
}

/**
 * A rewrite the model wrapped in one code fence is still the rewrite. A fence may
 * carry three backticks or more, because a model asked to answer in Markdown often
 * wraps a fenced answer in a longer fence.
 */
function unfence(text: string): string {
  const trimmed = text.trim()
  const match = /^`{3,}(?:markdown|md|text|prompt)?\s*\r?\n([\s\S]*?)\r?\n`{3,}$/i.exec(trimmed)
  return match === null ? trimmed : match[1]!.trim()
}

/** The lightest reasoning effort the model offers, so a rewrite spends little thinking. */
function lightestEffort(modelInfo: unknown): string | undefined {
  const efforts = (modelInfo as { reasoning?: { efforts?: unknown } } | null)?.reasoning?.efforts
  if (!Array.isArray(efforts)) return undefined
  for (const wanted of LIGHTEST_EFFORTS) {
    const hit = efforts.find(entry => String((entry as { id?: unknown } | null)?.id ?? '').toLowerCase() === wanted)
    const id = (hit as { id?: unknown } | null)?.id
    if (typeof id === 'string' && id !== '') return id
  }
  return undefined
}

/**
 * Create the polish service over a scope that declares `llm` and `agentDefaultModel`.
 * A host without either answers `available: false`, and the route then refuses the
 * request with a status the page can report instead of hanging.
 */
export function createPromptPolish(scope: DshScope): PromptPolishService {
  const llm = scope.get('llm') as {
    prepareCall?: (options: unknown, signal: AbortSignal, adjust: (controls: unknown, modelInfo: unknown) => unknown) => Promise<{ stream?: (request: unknown) => AsyncIterable<unknown>, config?: unknown }>
    stream?: (request: unknown) => AsyncIterable<unknown>
  } | undefined
  const defaultModel = scope.get('agentDefaultModel') as {
    currentSelection?: () => unknown
  } | undefined

  function selection(): { provider: string, model: string } | null {
    const picked = typeof defaultModel?.currentSelection === 'function' ? defaultModel.currentSelection() : null
    const provider = (picked as { provider?: unknown } | null)?.provider
    const model = (picked as { model?: unknown } | null)?.model
    if (typeof provider !== 'string' || provider === '' || typeof model !== 'string' || model === '') return null
    return { provider, model }
  }

  const available = (typeof llm?.prepareCall === 'function' || typeof llm?.stream === 'function') && selection() !== null

  async function polish(draft: string, style: PromptPolishStyle): Promise<PromptPolishAnswer> {
    const text = draft.trim()
    if (text === '') throw new Error('prompt polish: the draft is empty')
    if (text.length > PROMPT_POLISH_MAX) throw new Error(`prompt polish: the draft is longer than ${PROMPT_POLISH_MAX} characters`)
    const route = selection()
    if (route === null) throw new Error('prompt polish: this host offers no default model')
    if (typeof llm?.prepareCall !== 'function' && typeof llm?.stream !== 'function') throw new Error('prompt polish: this host offers no model runtime')

    const started = Date.now()
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(new Error('prompt polish timed out')), PROMPT_POLISH_TIMEOUT_MS)
    try {
      const request = {
        sessionId: randomUUID(),
        messages: [{ id: randomUUID(), role: 'user', content: [{ type: 'text', text }], source: { kind: 'dsh-claude-style-hb-prompt-polish' } }],
        system: INSTRUCTIONS[style],
        purpose: 'prompt-polish',
        signal: controller.signal,
      }
      let chunks: AsyncIterable<unknown>
      if (typeof llm.prepareCall === 'function') {
        const prepared = await llm.prepareCall({ provider: route.provider, model: route.model, maxTokens: MAX_TOKENS }, controller.signal, (controls, modelInfo) => {
          const effort = lightestEffort(modelInfo)
          return effort === undefined ? controls : { ...(controls as object), reasoningEffort: effort }
        })
        if (typeof prepared.stream !== 'function') throw new Error('prompt polish: the prepared model offered no stream')
        chunks = prepared.stream({ ...(prepared.config as object ?? route), ...request })
      } else {
        chunks = (llm.stream as (request: unknown) => AsyncIterable<unknown>)({ provider: route.provider, model: route.model, maxTokens: MAX_TOKENS, ...request })
      }

      let streamed = ''
      let blocked = ''
      for await (const chunk of chunks) {
        const piece = chunk as { type?: unknown, text?: unknown, block?: { type?: unknown, text?: unknown }, reason?: { kind?: unknown, failure?: { message?: unknown } } } | null
        if (piece === null) continue
        if (piece.type === 'text-delta' && typeof piece.text === 'string') streamed += piece.text
        else if (piece.type === 'block-end' && piece.block?.type === 'text' && typeof piece.block.text === 'string') blocked += piece.block.text
        else if (piece.type === 'finish') {
          const kind = piece.reason?.kind
          if (kind === 'error' || kind === 'aborted') throw new Error(String(piece.reason?.failure?.message ?? `prompt polish: the model request ${String(kind)}`))
        }
      }

      const polished = unfence(streamed === '' ? blocked : streamed)
      if (polished === '') throw new Error('prompt polish: the model returned nothing')
      return { polished, style, elapsedMs: Date.now() - started }
    } finally {
      clearTimeout(timer)
    }
  }

  return { available, polish }
}
