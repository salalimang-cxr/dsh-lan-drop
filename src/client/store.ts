import { API_PREFIX } from './constants'
import type { ActionResponse, ClientActions, ClientError, ClientSettings, ClientStateStore, Snapshot } from './types'

export function createStateStore(): ClientStateStore {
  let snapshot: Snapshot = {
    loading: true,
    state: null,
    error: null,
  }
  const listeners = new Set<(snapshot: Snapshot) => void>()
  const controllers = new Set<AbortController>()
  let inflight: Promise<any> | null = null
  let lastStateResponse: string | null = null
  let version = 0
  let disposed = false
  function emit() {
    for (const listener of [...listeners]) {
      try {
        listener(snapshot)
      } catch {}
    }
  }
  function publish(next: Snapshot) {
    snapshot = next
    emit()
  }
  async function request(pathName: string, options?: any): Promise<ActionResponse> {
    const controller = new AbortController()
    controllers.add(controller)
    const opts = options || {}
    const headers = {
      Accept: 'application/json',
      ...(opts.headers || {}),
    }
    try {
      const response = await fetch(API_PREFIX + pathName, {
        ...opts,
        headers,
        credentials: 'same-origin',
        cache: 'no-store',
        signal: controller.signal,
      })
      const raw = await response.text()
      // Polling returns the same JSON while the service is idle. Reusing the
      // previous snapshot avoids both JSON parsing and a full React re-render.
      if (pathName === '/api/state' && response.ok && raw === lastStateResponse) {
        return { ok: true, state: snapshot.state }
      }
      let body = null
      try {
        body = raw ? JSON.parse(raw) : null
      } catch {}
      if (!response.ok || !body || body.ok === false) {
        const detail = body && body.error ? body.error : {}
        const error = new Error(detail.message || (body && body.message) || `HTTP ${response.status}`) as ClientError
        error.code = detail.code || `HTTP_${response.status}`
        error.status = response.status
        throw error
      }
      if (pathName === '/api/state') lastStateResponse = raw
      return body
    } finally {
      controllers.delete(controller)
    }
  }
  async function refresh(): Promise<ActionResponse | undefined> {
    if (disposed) return
    if (inflight) return inflight
    const startVersion = version
    inflight = (async () => {
      try {
        const body = await request('/api/state', {
          method: 'GET',
        })
        if (!disposed && version === startVersion) {
          if (body.state !== snapshot.state || snapshot.loading || snapshot.error !== null) {
            publish({
              loading: false,
              state: body.state ?? null,
              error: null,
            })
          }
        }
      } catch (error) {
        if (disposed || (typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError'))
          return
        if (version === startVersion) {
          publish({
            loading: false,
            state: snapshot.state,
            error: error instanceof Error ? error : new Error(String(error)),
          })
        }
      } finally {
        inflight = null
      }
    })()
    return inflight
  }
  async function action(pathName: string, options?: any): Promise<ActionResponse> {
    const body = await request(pathName, options)
    if (!disposed) {
      version += 1
      // An action can change state between two identical-looking polls.
      // Force the next /api/state response to be parsed and compared.
      lastStateResponse = null
      if (body.state)
        publish({
          loading: false,
          state: body.state,
          error: null,
        })
    }
    return body
  }
  function dispose() {
    disposed = true
    for (const controller of controllers) {
      try {
        controller.abort()
      } catch {}
    }
    controllers.clear()
    listeners.clear()
  }
  return {
    get: () => snapshot,
    subscribe(listener: (snapshot: Snapshot) => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    refresh,
    action,
    dispose,
  }
}
export function createActions(store: ClientStateStore): ClientActions {
  const post = (pathName: string, payload?: any): Promise<ActionResponse> =>
    store.action(pathName, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload || {}),
    })
  return {
    refresh: () => post('/api/refresh'),
    checkAccess: () => post('/api/access/check'),
    fixAccess: () => post('/api/access/fix'),
    acknowledgeAccess: () => post('/api/access/acknowledge'),
    openAccess: (target: string) =>
      post('/api/access/open', {
        target,
      }),
    saveName: (displayName: string) =>
      post('/api/settings', {
        displayName,
      }),
    saveAvatar: (avatar: string) =>
      post('/api/settings', {
        avatar,
      }),
    saveAvatarImage: (avatarImage: string) =>
      post('/api/settings', {
        avatarImage,
      }),
    saveClientSettings: (settings: ClientSettings) => post('/api/settings', settings),
    saveDownloadDir: (downloadDir: string) =>
      post('/api/settings', {
        downloadDir,
      }),
    pickDownloadDir: () => post('/api/download-dir/pick'),
    setOnline: (online: boolean) => post('/api/presence', { online }),
    sendText: (peerId: string, text: string) =>
      post('/api/outgoing/text', {
        peerId,
        text,
      }),
    sendFile: (peerId: string, file: File) => {
      const query = new URLSearchParams({
        peerId,
        name: file.name,
        mime: file.type || 'application/octet-stream',
        size: String(file.size),
      })
      return store.action(`/api/outgoing/file?${query.toString()}`, {
        method: 'POST',
        headers: {
          'Content-Type': file.type || 'application/octet-stream',
        },
        body: file,
      })
    },
    accept: (id: string) => post(`/api/incoming/${encodeURIComponent(id)}/accept`),
    decline: (id: string) => post(`/api/incoming/${encodeURIComponent(id)}/decline`),
    cancel: (id: string) => post(`/api/outgoing/${encodeURIComponent(id)}/cancel`),
    revealReceived: (id: string) => post(`/api/received/${encodeURIComponent(id)}/reveal`),
    exportCache: () => post('/api/cache/export'),
    importCache: (document: unknown) => post('/api/cache/import', { document }),
  }
}
