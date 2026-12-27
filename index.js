import { API_PREFIX } from './lib/protocol.js'
import { LanDropService } from './lib/server.js'

export const inject = ['webServer']

/**
 * Register the same-origin management bridge and start the LAN listener pair.
 * All state lives in this plugin's effect, so disabling or reloading it closes
 * the HTTP/UDP sockets, aborts active uploads, and removes the bridge route.
 */
export function apply(ctx, config) {
  const logger = ctx.logger
  const adapter = logger
    ? {
        info: (...args) => logger.info?.(...args),
        warn: (...args) => logger.warn?.(...args),
        error: (...args) => logger.error?.(...args),
      }
    : null
  const service = new LanDropService(config || {}, adapter, {
    storageDomain: ctx.get('storageDomain'),
  })

  ctx.effect(() => {
    const disposeRoute = ctx.webServer.register({
      kind: 'prefix',
      path: API_PREFIX,
      auth: 'required',
      handler: (req, res) => service.handleManagementRequest(req, res),
    })
    void service.start()
    return async () => {
      disposeRoute()
      await service.stop()
    }
  }, 'lan-drop: listener and bridge')
}
