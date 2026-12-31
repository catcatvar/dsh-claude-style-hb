/**
 * Host half of dsh-claude-style-hb: the surfaces a browser-only plugin cannot
 * provide. It serves the model copy document, the code font and the reader's
 * own text faces, the OS username, the animation sheets, the reader's brand
 * images and the usage figures; the browser half fetches each.
 *
 * Every registration is defensive. A host without a web server, with the route
 * prefix taken, or with the settings service absent must still activate the
 * plugin, because a failed host fiber drops the client bundle from the module
 * graph and the whole skin with it.
 *
 * The routes live in routes.ts, widget capabilities in widget-usage.ts, and the
 * settings surface in settings.ts; this file mounts them and shares one usage
 * aggregator across them.
 */
import { PACKAGE_NAME } from '@dsh-claude-style/contracts/package'
import { registerRoutes } from './routes.js'
import type { DshContext, DshScope } from '@dsh-claude-style/engine/node/dsh'
import { registerSettings } from './settings.js'
import { createPromptPolish, type PromptPolishService } from './prompt-polish.js'
import { createUsage } from './usage.js'
import { registerWidgetUsage } from './widget-usage.js'

export const name = PACKAGE_NAME
export { Config } from './settings.js'

/**
 * Register the plugin's host surfaces.
 * @param ctx - host plugin context.
 * @param config - live plugin configuration supplied by the host loader.
 */
export function apply(ctx: DshContext, config?: Record<string, unknown>) {
  // Share one usage aggregator between HTTP routes and widget-board capabilities
  // so both surfaces reuse the same folded cache and never double-scan logs.
  const usage = createUsage(ctx)
  ctx.effect?.(() => () => { usage.dispose() })

  // The polish route rewrites a draft through the host's own model (D121). The
  // services are declared here because only an inject scope may read them, and the
  // route reads whichever of them is mounted at the moment of the request.
  let polish: PromptPolishService | null = null
  ctx.inject(['llm', 'agentDefaultModel'], (scope: DshScope) => {
    polish = createPromptPolish(scope)
    scope.effect(() => () => { polish = null }, `${PACKAGE_NAME}: prompt polish`)
  })

  // The property read inside registerRoutes (`scope.webServer`) is gated by the
  // fiber's inject declaration, and the host half re-applies while the web
  // server is already running (a hot relink after a client-bundle rebuild), so
  // the scope comes from inject.
  ctx.inject(['webServer'], (scope: DshScope) => { registerRoutes(ctx, scope, config, usage, () => polish) })

  registerSettings(ctx)
  registerWidgetUsage(ctx, usage)
}
