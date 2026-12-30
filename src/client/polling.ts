import { DEFAULT_CLIENT_SETTINGS } from './constants'
import type { ClientSettings, ClientStateStore, Snapshot } from './types'

export interface ClientPoller {
  start(): () => void
  setPanelActive(active: boolean): void
}

export function createClientPoller(
  store: ClientStateStore,
  initialSettings: ClientSettings = DEFAULT_CLIENT_SETTINGS,
): ClientPoller {
  let settings = { ...DEFAULT_CLIENT_SETTINGS, ...initialSettings }
  let panelActive = false
  let online = true
  let started = false
  let timer: number | null = null
  let unsubscribe: (() => void) | null = null

  function isVisible() {
    return typeof document === 'undefined' || !document.hidden
  }

  function currentDelay() {
    return (panelActive ? settings.panelRefreshSeconds : settings.idleRefreshSeconds) * 1000
  }

  function clearTimer() {
    if (timer !== null) {
      window.clearInterval(timer)
      timer = null
    }
  }

  function arm() {
    clearTimer()
    if (!started || !online || !isVisible()) return
    timer = window.setInterval(() => {
      if (online && isVisible()) void store.refresh()
    }, currentDelay())
  }

  function refreshNow() {
    if (online && isVisible()) void store.refresh()
  }

  function onVisibilityChange() {
    if (isVisible()) {
      refreshNow()
      arm()
    } else {
      clearTimer()
    }
  }

  function onFocus() {
    if (!isVisible()) return
    refreshNow()
    arm()
  }

  function applySnapshot(snapshot: Snapshot) {
    const state = snapshot.state
    if (!state) return
    let settingsChanged = false
    const next = state.clientSettings
    if (
      next &&
      (next.panelRefreshSeconds !== settings.panelRefreshSeconds ||
        next.idleRefreshSeconds !== settings.idleRefreshSeconds)
    ) {
      settings = { ...next }
      settingsChanged = true
    }
    let onlineChanged = false
    if (typeof state.online === 'boolean' && state.online !== online) {
      online = state.online
      onlineChanged = true
    }
    if (onlineChanged && !online) {
      clearTimer()
      return
    }
    if (onlineChanged && online) {
      refreshNow()
      arm()
      return
    }
    if (settingsChanged) arm()
  }

  function start() {
    if (started) return () => {}
    started = true
    unsubscribe = store.subscribe(applySnapshot)
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibilityChange)
    if (typeof window !== 'undefined') window.addEventListener('focus', onFocus)
    refreshNow()
    arm()
    return () => {
      if (!started) return
      started = false
      clearTimer()
      unsubscribe?.()
      unsubscribe = null
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibilityChange)
      if (typeof window !== 'undefined') window.removeEventListener('focus', onFocus)
    }
  }

  function setPanelActive(active: boolean) {
    if (panelActive === active) return
    panelActive = active
    if (!started) return
    if (active) refreshNow()
    arm()
  }

  return { start, setPanelActive }
}
