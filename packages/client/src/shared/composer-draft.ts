import { currentSessionId, hostConversation, hostSessions } from '@dsh-claude-style/engine/host'
import type { HostContext } from '@dsh-claude-style/engine/host'
import type { HostConversationInput } from '@dsh-claude-style/contracts/services'

/**
 * The composer the page is showing, with the session it belongs to (D121). Both
 * prompt tools read and write the same draft, so the way to reach it lives here
 * once instead of in each feature.
 *
 * A page whose session is not bound yet has no composer: the caller does nothing
 * rather than reaching for one that will arrive later.
 */
export interface CurrentComposer {
  sessionId: string
  input: HostConversationInput
}

export function currentComposer(ctx: HostContext): CurrentComposer | null {
  const sessionId = currentSessionId(ctx)
  if (sessionId === null) return null
  const binding = hostSessions(ctx)?.binding(sessionId)
  if (binding === undefined || binding === null) return null
  const conversation = hostConversation(binding.ctx)
  if (conversation === null) return null
  return { sessionId, input: conversation.input.for(binding.ctx) }
}

/** How long a session the host is still mounting may take to hand its composer over. */
const DRAFT_SEED_WAIT_MS = 4000
/** How often the binding is looked at while that wait runs. */
const DRAFT_SEED_POLL_MS = 60

/**
 * Put `text` into one session's composer and wait until it really lands there; when
 * `send` is true, hand it to the host's own submit action, the same entry the send
 * button takes (D111, D122).
 *
 * A session that has just been created or opened may not be bound yet, so the
 * binding is looked at again on a fixed interval; once the wait runs out the call
 * throws, because the caller's text must not disappear quietly.
 */
export async function seedDraft(ctx: HostContext, sessionId: string, text: string, send: boolean): Promise<void> {
  const deadline = Date.now() + DRAFT_SEED_WAIT_MS
  for (;;) {
    const binding = hostSessions(ctx)?.binding(sessionId)
    const conversation = binding === undefined || binding === null ? null : hostConversation(binding.ctx)
    if (binding !== undefined && binding !== null && conversation !== null) {
      const input = conversation.input.for(binding.ctx)
      input.setDraft(text)
      if (send) {
        if (typeof input.actions?.submit !== 'function') throw new Error('dsh-claude-style-hb: the host composer offers no submit action')
        input.actions.submit()
      } else {
        input.focus()
      }
      return
    }
    if (Date.now() >= deadline) throw new Error(`dsh-claude-style-hb: the session ${sessionId} never bound its composer`)
    await new Promise<void>((resolve) => { setTimeout(resolve, DRAFT_SEED_POLL_MS) })
  }
}
