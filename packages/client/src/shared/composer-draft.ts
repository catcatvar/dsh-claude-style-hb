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
