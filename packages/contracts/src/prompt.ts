/**
 * The prompt tools' shared contract (D121): the styles a draft can be rewritten in,
 * the shapes the private route carries, and the limits both halves hold to.
 */

/** How a draft is rewritten: as natural prose, as a structured brief, or as an engineering task. */
export const PROMPT_POLISH_NATURAL = 'natural'
export const PROMPT_POLISH_STRUCTURED = 'structured'
export const PROMPT_POLISH_ENGINEERING = 'engineering'
export const PROMPT_POLISH_STYLES = [PROMPT_POLISH_NATURAL, PROMPT_POLISH_STRUCTURED, PROMPT_POLISH_ENGINEERING] as const
export type PromptPolishStyle = typeof PROMPT_POLISH_STYLES[number]

/** The longest draft the route rewrites, in characters; a longer one is refused rather than cut. */
export const PROMPT_POLISH_MAX = 32000

/** How long the host waits for the model before giving up on a draft, in milliseconds. */
export const PROMPT_POLISH_TIMEOUT_MS = 45000

/** What one polish request carries. */
export interface PromptPolishRequest {
  /** The draft to rewrite; the route trims it and refuses an empty one. */
  draft: string
  /** How to rewrite it. */
  style: PromptPolishStyle
}

/** What a successful polish answers. */
export interface PromptPolishAnswer {
  polished: string
  style: PromptPolishStyle
  /** How long the model took, in milliseconds. */
  elapsedMs: number
}

/** How many drafts one session keeps; the oldest falls off when a new one arrives (D121). */
export const PROMPT_STASH_LIMIT = 10

/** The longest draft a stash entry holds, in characters. */
export const PROMPT_STASH_MAX = 32000
