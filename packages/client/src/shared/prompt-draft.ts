import { PROMPT_STASH_LIMIT, PROMPT_STASH_MAX } from '@dsh-claude-style/contracts/prompt'

/**
 * The stash's own arithmetic (D121): which drafts it keeps and in what order. Kept
 * apart from the feature so a spec can judge it without a composer or a browser.
 */

/**
 * The stash after putting one draft away: it goes to the front, an identical copy
 * already in the list moves up rather than appearing twice, and the oldest falls off
 * once the list is full. An empty draft, or one past the cap, is not stored.
 */
export function stashDraft(entries: readonly string[], draft: string): string[] {
  const text = draft.trim() === '' ? '' : draft
  if (text === '' || text.length > PROMPT_STASH_MAX) return [...entries]
  return [text, ...entries.filter(entry => entry !== text)].slice(0, PROMPT_STASH_LIMIT)
}

/**
 * The stash after taking the newest draft back: it leaves the list, and a list with
 * nothing in it hands back nothing to restore.
 */
export function takeDraft(entries: readonly string[]): { entries: string[], draft: string | null } {
  if (entries.length === 0) return { entries: [], draft: null }
  const [first, ...rest] = entries
  return { entries: rest, draft: first ?? null }
}

/** A stored list read back: anything that is not a list of texts reads as empty. */
export function readStash(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  const out: string[] = []
  for (const entry of raw) {
    if (typeof entry !== 'string' || entry === '' || entry.length > PROMPT_STASH_MAX) continue
    if (out.includes(entry)) continue
    out.push(entry)
    if (out.length === PROMPT_STASH_LIMIT) break
  }
  return out
}
